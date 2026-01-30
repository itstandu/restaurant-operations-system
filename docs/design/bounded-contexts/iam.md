# Identity & Access Management (IAM)

**Mục đích**: Quản lý người dùng, xác thực, phân quyền

**Domain**: User, Role, Permission, Authentication, Authorization

## Modules

### 1.1 Tenant Module

- **Responsibility**: Quản lý tenant (đa nhà hàng)
- **Entities**: Tenant, TenantSettings
- **Services**: TenantService
- **Repositories**: TenantRepository
- **APIs**:
  - `POST /api/v1/tenants` - Tạo tenant (Super Admin only)
  - `GET /api/v1/tenants` - List tenants (Super Admin only)
  - `GET /api/v1/tenants/{id}` - Chi tiết tenant
  - `PATCH /api/v1/tenants/{id}` - Cập nhật tenant
  - `POST /api/v1/tenants/{id}/suspend` - Suspend tenant (Super Admin only)

### 1.2 User Module

- **Responsibility**: Quản lý user, activation
- **Entities**: User, UserStatus
- **Services**: UserService
- **Repositories**: UserRepository
- **APIs**:
  - `POST /api/v1/users` - Tạo user (Tenant Admin only)
  - `GET /api/v1/users` - List users
  - `GET /api/v1/users/{id}` - Chi tiết user
  - `PATCH /api/v1/users/{id}` - Cập nhật user
  - `POST /api/v1/users/{id}/activate` - Activate user
  - `POST /api/v1/users/{id}/suspend` - Suspend user

### 1.3 Authentication Module

- **Responsibility**: Login, logout, token management
- **Entities**: Session, Token
- **Services**: AuthService, TokenService
- **Repositories**: SessionRepository
- **APIs**:
  - `POST /api/v1/auth/login` - Login
  - `POST /api/v1/auth/logout` - Logout
  - `POST /api/v1/auth/refresh` - Refresh token (future)

### 1.4 Role & Permission Module

- **Responsibility**: Quản lý role, permission
- **Entities**: Role, Permission, UserRole, RolePermission
- **Services**: RoleService, PermissionService
- **Repositories**: RoleRepository, PermissionRepository
- **APIs**:
  - `POST /api/v1/roles` - Tạo role (Tenant Admin only)
  - `GET /api/v1/roles` - List roles
  - `POST /api/v1/roles/{id}/permissions` - Assign permissions to role
  - `POST /api/v1/users/{id}/roles` - Assign roles to user

## Events Published

- `UserCreated`
- `UserActivated`
- `UserSuspended`
- `RoleCreated`
- `PermissionGranted`

## Events Consumed

- None (root context)

## Dependencies

- No dependencies (foundation context)
