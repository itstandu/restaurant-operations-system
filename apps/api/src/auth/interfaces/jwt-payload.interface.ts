export interface JwtPayload {
  sub: string; // user id
  email: string;
  tenantId: string;
  roles: string[];
  permissions: string[];
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  tenantId: string;
  roles: string[];
  permissions: string[];
}
