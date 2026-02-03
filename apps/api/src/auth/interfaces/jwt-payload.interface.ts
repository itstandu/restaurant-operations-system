export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  roles: string[];
  permissions: string[];
  exp?: number;
  iat?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  tenantId: string;
  roles: string[];
  permissions: string[];
  exp?: number;
  expiresAt?: string;
}
