import dayjs from 'dayjs';

import type { AuthUser } from '@/types';

let session: AuthUser | null = null;
let accessToken: string | null = null;

function decodeJwt(token: string): { exp?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(
      decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join(''),
      ),
    );
    return decoded;
  } catch {
    return null;
  }
}

export const sessionStore = {
  getSession: (): AuthUser | null => session,

  setSession: (user: AuthUser | null): void => {
    session = user;
  },

  getAccessToken: (): string | null => accessToken,

  setAccessToken: (token: string | null): void => {
    accessToken = token;
    if (token && session) {
      const decoded = decodeJwt(token);
      if (decoded?.exp) {
        session.expiresAt = dayjs.unix(decoded.exp).toISOString();
      }
    }
  },

  clearSession: (): void => {
    session = null;
    accessToken = null;
  },

  getTenantId: (): string | null => session?.tenantId ?? null,

  hasTenant: (): boolean => !!session?.tenantId,
};
