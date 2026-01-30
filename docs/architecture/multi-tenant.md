# Multi-tenant Design

Thiết kế multi-tenant và tenant isolation strategy.

## Định nghĩa Tenant

Mỗi **tenant** đại diện cho một nhà hàng độc lập. Mỗi tenant:

- Có data namespace riêng biệt
- Quản lý users, roles, permissions riêng
- Hoạt động độc lập với các tenant khác
- Có Tenant Admin quản lý settings của tenant

## Tenant Isolation Strategy

**Row-level security (RLS) via application-level filtering:**

Tất cả các bảng tenant-scoped đều có cột `tenantId`. Mọi query database tự động filter theo tenant ID hiện tại. Approach này được chọn thay vì:

- **Separate databases**: Quá đắt ở scale lớn, migrations phức tạp
- **Schema-per-tenant**: PostgreSQL schema limit (~64K), quản lý phức tạp
- **Shared tables with tenantId**: Approach được chọn - đơn giản, scalable, performant với proper indexing

**Implementation pattern:**

```typescript
// Mọi service method đều include tenant context
async findAll(tenantId: string): Promise<Order[]> {
  return this.prisma.order.findMany({
    where: { tenantId, deletedAt: null }
  });
}
```

**Enforcement:**

- Tenant context được extract từ JWT token trong authentication guard
- Tenant context được lưu trong request-scoped service/guard
- Database queries fail-safe: nếu thiếu tenantId, query trả về empty
- Middleware validate tenantId presence trước khi đến controllers

## Tenant Context Resolution

**Request lifecycle:**

1. **Authentication**: JWT token chứa `tenantId` và `userId`
2. **Guard extraction**: `TenantGuard` extract `tenantId` từ token
3. **Request context**: Tenant ID được lưu trong `Request.tenantId` (custom property)
4. **Service layer**: Services nhận `tenantId` qua dependency injection hoặc method parameter
5. **Database queries**: Prisma queries tự động include `tenantId` filter

**Super Admin exception:**

- Super Admin tokens chứa `tenantId: null`
- Super Admin có thể access data của bất kỳ tenant nào (cho support/debugging)
- Cần explicit tenant selection: `?tenantId=xxx` query parameter

## Data Access Rules và Enforcement

**Rules:**

1. **Tenant users**: Chỉ có thể access data của tenant mình
2. **Super Admin**: Có thể access data của bất kỳ tenant nào với explicit tenant selection
3. **Cross-tenant access**: Explicitly forbidden - không có API endpoints cho phép cross-tenant operations
4. **Soft deletes**: Deleted records vẫn ở trong database nhưng được filter bởi `deletedAt IS NULL`

**Enforcement layers:**

- **Authentication Guard**: Validate JWT và extract tenant context
- **Authorization Guard**: Validate user có permission cho action requested
- **Service layer**: Tất cả queries include tenant filter
- **Database constraints**: Foreign keys include `tenantId` để prevent cross-tenant references

## Common Multi-Tenant Failure Cases và Mitigations

**1. Tenant data leakage**

- **Risk**: Query thiếu tenantId filter trả về data của tất cả tenants
- **Mitigation**: Type-safe Prisma client wrapper yêu cầu tenantId parameter
- **Mitigation**: Automated tests verify empty results khi tenantId mismatches

**2. Super Admin accidentally accessing wrong tenant**

- **Risk**: Super Admin quên specify tenantId
- **Mitigation**: Super Admin endpoints yêu cầu explicit `tenantId` query parameter
- **Mitigation**: Audit logging cho tất cả Super Admin data access

**3. Performance degradation với nhiều tenants**

- **Risk**: Queries chậm lại khi số lượng tenant tăng
- **Mitigation**: Composite indexes trên `(tenantId, deletedAt, createdAt)` cho common queries
- **Mitigation**: Connection pooling và query optimization
- **Future**: Read replicas cho reporting queries

**4. Tenant isolation trong caching**

- **Risk**: Redis cache keys collide giữa các tenants
- **Mitigation**: Tất cả cache keys prefixed với `tenant:{tenantId}:`
- **Mitigation**: Cache invalidation scoped to tenant

## Tenant Scoping Strategy

**Pattern: Mọi tenant-scoped table include:**

- `tenantId UUID NOT NULL` - Foreign key to Tenant
- Composite indexes trên `(tenantId, deletedAt, createdAt)` cho common queries
- Foreign key constraint: `FOREIGN KEY (tenantId) REFERENCES Tenant(id)`

**Non-tenant tables:**

- `Tenant` - Không có tenantId (top-level)
- `Permission` - Global permissions, không tenant-scoped
- `Session` - User sessions (scoped via userId → tenantId)

**Query pattern:**

```sql
-- Tất cả queries include tenant filter
SELECT * FROM Order
WHERE tenantId = $1
  AND deletedAt IS NULL
ORDER BY createdAt DESC;
```
