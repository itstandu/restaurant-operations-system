'use client';

import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { authApi } from '@/lib/auth-api';
import { sessionStore } from '@/lib/session-store';
import type { AuthUser } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined,
);

const REFRESH_THRESHOLD_MS = 5 * 60 * 1000;
const PRE_EXPIRY_MS = 2 * 60 * 1000;
const ACTIVITY_THROTTLE_MS = 60 * 1000;

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const t = useTranslations('session');
  const tCommon = useTranslations('UI.common');
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [showPreExpiryModal, setShowPreExpiryModal] = React.useState(false);
  const preExpiryTimeoutRef = React.useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const expiryTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const lastActivityRefreshRef = React.useRef(0);
  const expiresAtRef = React.useRef<string | undefined>(user?.expiresAt);

  const refreshUser = React.useCallback(async () => {
    try {
      const newToken = await authApi.refreshAccessToken();
      if (!newToken) return false;
      const userData = sessionStore.getSession();
      if (userData) {
        setUser(userData);
      }
      return true;
    } catch {
      sessionStore.clearSession();
      setUser(null);
      return false;
    }
  }, []);

  const schedulePreExpiry = React.useCallback(
    (expiresAt: string) => {
      if (preExpiryTimeoutRef.current) {
        clearTimeout(preExpiryTimeoutRef.current);
        preExpiryTimeoutRef.current = null;
      }
      const msUntilExpiry = dayjs(expiresAt).valueOf() - dayjs().valueOf();
      const msUntilWarning = msUntilExpiry - PRE_EXPIRY_MS;
      if (msUntilWarning <= 0) {
        void refreshUser().then((ok) => {
          if (!ok) setShowPreExpiryModal(true);
        });
        return;
      }
      preExpiryTimeoutRef.current = setTimeout(() => {
        preExpiryTimeoutRef.current = null;
        void refreshUser().then((ok) => {
          if (!ok) setShowPreExpiryModal(true);
        });
      }, msUntilWarning);
    },
    [refreshUser],
  );

  React.useEffect(() => {
    const initAuth = async () => {
      try {
        const newToken = await authApi.refreshAccessToken();
        if (newToken) {
          setUser(sessionStore.getSession());
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    void initAuth();
  }, []);

  const clearSessionAndRedirect = React.useCallback(() => {
    setShowPreExpiryModal(false);
    sessionStore.clearSession();
    setUser(null);
    router.push('/login');
  }, [router]);

  React.useEffect(() => {
    if (!user?.expiresAt) return;
    expiresAtRef.current = user.expiresAt;
    schedulePreExpiry(user.expiresAt);
    const msUntilExpiry = dayjs(user.expiresAt).valueOf() - dayjs().valueOf();
    if (msUntilExpiry > 0) {
      expiryTimeoutRef.current = setTimeout(() => {
        expiryTimeoutRef.current = null;
        clearSessionAndRedirect();
      }, msUntilExpiry);
    } else {
      clearSessionAndRedirect();
    }
    return () => {
      if (preExpiryTimeoutRef.current) {
        clearTimeout(preExpiryTimeoutRef.current);
        preExpiryTimeoutRef.current = null;
      }
      if (expiryTimeoutRef.current) {
        clearTimeout(expiryTimeoutRef.current);
        expiryTimeoutRef.current = null;
      }
    };
  }, [user?.expiresAt, schedulePreExpiry, clearSessionAndRedirect]);

  React.useEffect(() => {
    if (!user?.expiresAt) return;
    const handleActivity = () => {
      const exp = expiresAtRef.current;
      if (!exp) return;
      const now = dayjs().valueOf();
      if (now - lastActivityRefreshRef.current < ACTIVITY_THROTTLE_MS) return;
      const msLeft = dayjs(exp).valueOf() - now;
      if (msLeft >= REFRESH_THRESHOLD_MS) return;
      lastActivityRefreshRef.current = now;
      void refreshUser();
    };
    const opts = { passive: true, capture: true };
    window.addEventListener('mousemove', handleActivity, opts);
    window.addEventListener('keydown', handleActivity, opts);
    window.addEventListener('scroll', handleActivity, opts);
    window.addEventListener('click', handleActivity, opts);
    return () => {
      window.removeEventListener('mousemove', handleActivity, opts);
      window.removeEventListener('keydown', handleActivity, opts);
      window.removeEventListener('scroll', handleActivity, opts);
      window.removeEventListener('click', handleActivity, opts);
    };
  }, [user?.expiresAt, refreshUser]);

  const login = React.useCallback(
    async (credentials: { email: string; password: string }) => {
      const response = await authApi.login(credentials);
      const userData = {
        id: response.user.id,
        email: response.user.email,
        firstName: response.user.firstName,
        lastName: response.user.lastName,
        tenantId: response.user.tenantId,
        roles: response.user.roles,
        permissions: response.user.permissions ?? [],
      };
      sessionStore.setSession(userData);
      sessionStore.setAccessToken(response.accessToken);
      setUser(sessionStore.getSession());
    },
    [],
  );

  const logout = React.useCallback(async () => {
    setShowPreExpiryModal(false);
    await authApi.logout();
    setUser(null);
    router.push('/login');
  }, [router]);

  const handlePreExpiryContinue = React.useCallback(async () => {
    const ok = await refreshUser();
    if (ok) setShowPreExpiryModal(false);
  }, [refreshUser]);

  const value = React.useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, logout, refreshUser],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <Dialog open={showPreExpiryModal} onOpenChange={setShowPreExpiryModal}>
        <DialogContent
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{t('expiringTitle')}</DialogTitle>
            <DialogDescription>{t('expiringMessage')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={logout}>
              {tCommon('logout')}
            </Button>
            <Button onClick={handlePreExpiryContinue}>{t('continue')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
