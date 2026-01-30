# Role & Permission

Chi tiết tính năng phân quyền RBAC.

## System Roles

### Predefined Roles

- **Super Admin**: Platform-wide access, quản lý tenants
- **Tenant Admin**: Full access trong tenant, quản lý users/roles
- **Manager**: Xem reports, quản lý menu, quản lý orders
- **Waiter**: Tạo orders, cập nhật order status, xem assigned tables
- **Kitchen Staff**: Xem orders, cập nhật kitchen status
- **Cashier**: Process payments, xem orders

### Role Permissions

Mỗi role có permissions cụ thể:

- **Super Admin**: `tenant:*`, `user:*` (all tenants)
- **Tenant Admin**: `user:*`, `role:*`, `menu:*`, `table:*`, `order:*`, `payment:*` (own tenant)
- **Manager**: `menu:read`, `menu:update`, `order:read`, `order:update`, `report:read`
- **Waiter**: `order:create`, `order:update`, `order:read`, `table:read`
- **Kitchen Staff**: `order:read`, `order:item:update`
- **Cashier**: `order:read`, `payment:process`

## Permission Model

### Resource + Action Format

- **Format**: `{resource}:{action}`
- **Resources**: order, menu, table, user, role, payment, report
- **Actions**: create, read, update, delete, manage

### Permission Examples

- `order:create` - Có thể tạo orders
- `order:update` - Có thể cập nhật orders
- `menu:manage` - Full menu management
- `user:read` - Có thể xem users (nhưng không sửa)

### Permission Inheritance

- **manage permission**: Implies tất cả actions (create, read, update, delete)
- **Multiple permissions**: Roles có thể có nhiều permissions
- **Permission union**: Users với nhiều roles có union của permissions

## Custom Roles (Future)

### Create Custom Role

- **Role creation**: Tenant Admin có thể tạo custom roles
- **Permission assignment**: Assign permissions to custom role
- **Role templates**: Role templates cho common use cases

### Role Management

- **Update role**: Update role permissions
- **Delete role**: Delete role (chỉ khi không có users)
- **Role cloning**: Clone existing role

## Authorization Layers

### API Layer

- **Guards**: Check permissions trước khi vào business logic
- **Decorators**: `@RequirePermission('order:create')`
- **403 Forbidden**: Return 403 nếu không có permission

### Domain Layer

- **Domain services**: Check permissions trong domain logic
- **Business rules**: Enforce permissions trong business rules

### Data Layer

- **Row-level security**: Tenant isolation với tenantId filter
- **Query filtering**: Automatic filter by tenantId

## Permission Evaluation

### Permission Check Flow

1. **Extract user**: Get user từ JWT token
2. **Get roles**: Get user roles
3. **Get permissions**: Get permissions từ roles
4. **Check permission**: Check if user has required permission
5. **Allow/Deny**: Allow hoặc deny request

### Permission Caching

- **Cache permissions**: Cache user permissions (15 minutes)
- **Cache invalidation**: Invalidate cache khi role/permission changes
- **Permission refresh**: Refresh permissions khi needed
