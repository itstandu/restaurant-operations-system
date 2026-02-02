# Identity & Access Management - Critical Priority

## Tổng quan

IAM là foundation context, cung cấp authentication, authorization, và user management.

**Timeline**: Sprint 1
**Status**: 🟢 Completed (Phase 1)

**Modules:**

- **Tenant Module** (1.1) - Tenant management
- **User Module** (1.2) - User management
- **Authentication Module** (1.3) - Login, logout, JWT
- **Role & Permission Module** (1.4) - RBAC

---

## Sprint 1: Core IAM

### Tenant Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: Tenant Module

#### Yêu cầu tối thiểu

- [ ] Tạo Tenant (Super Admin only)
- [ ] List Tenants (Super Admin only)
- [ ] Cập nhật Tenant settings
- [ ] Suspend/Unsuspend Tenant
- [ ] Tenant context resolution

#### Infrastructure ✅

- [x] Project structure setup ✅
- [x] Database configuration ✅
- [x] Docker setup ✅

#### APIs

- `POST /api/v1/tenants` - Tạo tenant (Super Admin)
- `GET /api/v1/tenants` - List tenants (Super Admin)
- `GET /api/v1/tenants/{id}` - Chi tiết tenant
- `PATCH /api/v1/tenants/{id}` - Cập nhật tenant
- `POST /api/v1/tenants/{id}/suspend` - Suspend tenant

#### Entities

- Tenant, TenantSettings

#### Services

- TenantService

#### Repositories

- TenantRepository

---

### User Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: User Module

#### Yêu cầu tối thiểu

- [ ] Tạo User (Tenant Admin)
- [ ] List Users
- [ ] Cập nhật User
- [ ] Activate/Suspend User
- [ ] Assign Roles to User

#### APIs

- `POST /api/v1/users` - Tạo user
- `GET /api/v1/users` - List users
- `GET /api/v1/users/{id}` - Chi tiết user
- `PATCH /api/v1/users/{id}` - Cập nhật user
- `POST /api/v1/users/{id}/activate` - Activate user
- `POST /api/v1/users/{id}/suspend` - Suspend user
- `POST /api/v1/users/{id}/roles` - Assign roles

#### Entities

- User, UserStatus

#### Services

- UserService

#### Repositories

- UserRepository

#### Events Published

- `UserCreated`
- `UserActivated`
- `UserSuspended`

---

### Authentication Module (1.3)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: Authentication Module

#### Yêu cầu tối thiểu

- [ ] Login với email/password
- [ ] JWT token generation
- [ ] Token validation
- [ ] Logout
- [ ] Tenant context trong token

#### APIs

- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout

#### Entities

- Session (future)

#### Services

- AuthService, TokenService

#### Repositories

- SessionRepository (future)

---

### Role & Permission Module (1.4)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: Role & Permission Module

#### Yêu cầu tối thiểu

- [ ] System roles (Super Admin, Tenant Admin, Manager, Waiter, Kitchen Staff, Cashier)
- [ ] Permission model (resource:action)
- [ ] Assign permissions to roles
- [ ] Assign roles to users
- [ ] Permission checking trong guards

#### APIs

- `GET /api/v1/roles` - List roles
- `POST /api/v1/roles/{id}/permissions` - Assign permissions
- `POST /api/v1/users/{id}/roles` - Assign roles

#### Entities

- Role, Permission, UserRole, RolePermission

#### Services

- RoleService, PermissionService

#### Repositories

- RoleRepository, PermissionRepository

#### Events Published

- `RoleCreated`
- `PermissionGranted`
