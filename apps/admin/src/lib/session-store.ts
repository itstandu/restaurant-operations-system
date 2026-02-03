import type { AuthUser } from '@/types';

let session: AuthUser | null = null;

export const sessionStore = {
  getSession: (): AuthUser | null => session,

  setSession: (user: AuthUser | null): void => {
    session = user;
  },

  clearSession: (): void => {
    session = null;
  },

  getTenantId: (): string | null => session?.tenantId ?? null,

  hasTenant: (): boolean => !!session?.tenantId,
};
