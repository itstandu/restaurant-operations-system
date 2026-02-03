'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';

import { authApi } from '@/lib/auth-api';
import { sessionStore } from '@/lib/session-store';
import type { AuthUser } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined,
);

const SESSION_REFRESH_MS = 60 * 1000;

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const sessionIntervalRef = React.useRef<ReturnType<
    typeof setInterval
  > | null>(null);

  const stopSessionRefresh = React.useCallback(() => {
    if (sessionIntervalRef.current) {
      clearInterval(sessionIntervalRef.current);
      sessionIntervalRef.current = null;
    }
  }, []);

  const refreshUser = React.useCallback(async () => {
    try {
      const userData = await authApi.getSession();
      sessionStore.setSession(userData);
      setUser(userData);
    } catch {
      stopSessionRefresh();
      sessionStore.clearSession();
      setUser(null);
    }
  }, [stopSessionRefresh]);

  React.useEffect(() => {
    const initAuth = async () => {
      try {
        await refreshUser();
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    void initAuth();
  }, [refreshUser]);

  React.useEffect(() => {
    if (!user) {
      stopSessionRefresh();
      return;
    }
    sessionIntervalRef.current = setInterval(() => {
      void refreshUser();
    }, SESSION_REFRESH_MS);
    return stopSessionRefresh;
  }, [user, refreshUser, stopSessionRefresh]);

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
      setUser(userData);
    },
    [],
  );

  const logout = React.useCallback(async () => {
    await authApi.logout();
    setUser(null);
    router.push('/login');
  }, [router]);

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

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
