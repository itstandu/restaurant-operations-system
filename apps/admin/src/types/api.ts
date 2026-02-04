export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  tenantId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  userRoles: UserRole[];
}

export interface UserRole {
  userId: string;
  roleId: string;
  role: Role;
  createdAt: string;
}

export interface Role {
  id: string;
  tenantId: string;
  name: Record<string, string>;
  description?: Record<string, string> | null;
  isSystemRole: boolean;
  createdAt: string;
  updatedAt: string;
  rolePermissions?: RolePermission[];
}

export interface RolePermission {
  roleId: string;
  permissionId: string;
  permission: Permission;
  createdAt: string;
}

export interface Permission {
  id: string;
  resource: string;
  action: string;
  description?: string;
}

export interface Tenant {
  id: string;
  name: Record<string, string>;
  slug: string;
  isActive: boolean;
  settings?: TenantSettings;
  createdAt: string;
  updatedAt: string;
}

export interface TenantSettings {
  timezone?: string;
  currency?: string;
  businessHours?: {
    open: string;
    close: string;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  tenantId: string;
  roles: string[];
  permissions: string[];
  expiresAt?: string;
}

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    tenantId: string;
    tenantName?: string;
    roles: string[];
    permissions?: string[];
  };
}

export interface RefreshResponse {
  accessToken: string;
  expiresAt: string;
}

// API Error Response with messageKey for i18n
export interface ApiErrorResponse {
  success: false;
  messageKey: string;
  statusCode: number;
  metadata?: Record<string, any>;
  timestamp?: string;
  path?: string;
}

// API Success Response
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  messageKey?: string;
  metadata?: Record<string, any>;
}

// Legacy ApiError (for backward compatibility during migration)
export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
