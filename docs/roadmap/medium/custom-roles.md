# Custom Roles & Permissions - Medium Priority

## Tổng quan

Custom Roles cho phép Tenant Admin tạo roles riêng với permissions tùy chỉnh.

**Timeline**: Sprint 6-7
**Status**: 🔴 Not Started

**Modules:**

- **Custom Role Module** (1.1) - Custom role creation và management
- **Permission Management Module** (1.2) - Advanced permission management

---

## Sprint 6: Custom Roles

### Custom Role Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 6
**Module**: Custom Role Module

#### Yêu cầu tối thiểu

- [ ] Tạo custom role
- [ ] Assign permissions to custom role
- [ ] Update custom role
- [ ] Delete custom role (chỉ khi không có users)
- [ ] Role templates

#### APIs

- `POST /api/v1/roles` - Tạo custom role
- `PATCH /api/v1/roles/{id}` - Cập nhật role
- `DELETE /api/v1/roles/{id}` - Xóa role
- `POST /api/v1/roles/{id}/permissions` - Assign permissions

#### Entities

- Role (extend với isSystemRole flag)

#### Services

- CustomRoleService

#### Repositories

- RoleRepository (reuse)

#### Business Rules

- System roles không thể delete
- Custom roles chỉ có thể delete khi không có users assigned
- Role names phải unique within tenant

---

## Sprint 7: Advanced Permissions

### Permission Management Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 7
**Module**: Permission Management Module

#### Yêu cầu tối thiểu

- [ ] Permission inheritance
- [ ] Permission groups
- [ ] Conditional permissions (future)
- [ ] Permission audit

#### APIs

- `GET /api/v1/permissions` - List all permissions
- `GET /api/v1/permissions/groups` - Permission groups
- `GET /api/v1/users/{id}/permissions` - User effective permissions

#### Services

- PermissionManagementService
