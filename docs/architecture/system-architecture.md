# Kiến trúc hệ thống

## Tổng quan

Restaurant Operations System được thiết kế theo kiến trúc **monolith-first** với khả năng mở rộng:

- **Phase 1**: Monolith DDD chuẩn (tất cả chạy chung trong NestJS app)
- **Phase 2**: Event-driven monolith (các bounded context giao tiếp qua event nội bộ)
- **Phase 3**: Tách một số service (notifications, reporting) khi thực sự cần scale

Xuyên suốt, hệ thống tuân các nguyên tắc:

- **Multi-tenant isolation**: Dữ liệu hoàn toàn tách biệt giữa các tenant
- **State machine**: Order lifecycle được quản lý bằng state machine
- **RBAC**: Phân quyền dựa trên role và permission
- **Event-driven**: Hành động quan trọng sinh event để tích hợp và audit

## Monorepo Structure

```
restaurant-operations-system/
├── apps/
│   ├── api/              # NestJS backend API
│   └── admin/           # Next.js admin frontend
└── packages/
    ├── @repo/api/              # Shared API types, DTOs, entities
    ├── @repo/ui/               # Shared React components
    ├── @repo/eslint-config/    # Shared ESLint configurations
    └── @repo/typescript-config/ # Shared TypeScript configurations
```

### Logical Separation

**Apps** (`apps/`):

- **api**: Backend REST API built with NestJS
  - Handles all business logic
  - Database access via Prisma ORM
  - Authentication and authorization
  - Multi-tenant context resolution
- **admin**: Frontend admin dashboard built with Next.js
  - Super Admin interface
  - Tenant Admin interface
  - Staff management interfaces
  - Real-time order monitoring

**Packages** (`packages/`):

- **@repo/api**: Shared TypeScript types, DTOs, and entities
  - Ensures type safety across frontend and backend
  - Single source of truth for API contracts
- **@repo/ui**: Shared React component library
  - Reusable UI components
  - Consistent design system

## Kiến trúc tổng thể

```
┌─────────────────────────────────────────────────────────────┐
│              admin (Next.js Frontend)                        │
│         (SSR, Client-side React, DDD Structure)            │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP/REST
┌─────────────────────────────────────────────────────────────┐
│              api (NestJS RESTful API)                        │
│         (Authentication, Authorization, Rate Limiting)       │
│         (DDD: Domain, Application, Infrastructure,          │
│          Interfaces layers)                                 │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
┌───────▼──────┐ ┌─────▼──────┐ ┌─────▼──────┐
│  IAM Context │ │ Menu       │ │ Order      │
│   (DDD)      │ │ Context    │ │ Context    │
│              │ │   (DDD)    │ │   (DDD)    │
└───────┬──────┘ └─────┬──────┘ └─────┬──────┘
        │              │              │
        └──────────────┼──────────────┘
                       │
              ┌────────▼────────┐
              │  State Machine  │
              │   (Order States)│
              │     (DDD)       │
              └────────┬────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
┌───────▼──────┐ ┌─────▼──────┐ ┌─────▼──────┐
│   Table &    │ │  Kitchen   │ │  Payment   │
│   QR Context │ │  Context   │ │  Context   │
│   (DDD)      │ │   (DDD)    │ │   (DDD)    │
└───────┬──────┘ └─────┬──────┘ └─────┬──────┘
        │              │              │
        └──────────────┼──────────────┘
                       │
        ┌──────────────┼──────────────┐
        │                             │
┌───────▼──────┐                ┌─────▼──────┐
│  PostgreSQL  │                │   Redis    │
│  (Database)  │                │  (Cache +  │
│              │                │  Event Bus)│
└──────────────┘                └────────────┘
```

## Tại sao Monorepo thay vì Multi-Repo

**Ưu điểm:**

1. **Type safety**: Shared types giữa frontend và backend ngăn chặn API contract mismatch
2. **Atomic changes**: Thay đổi API và frontend có thể commit cùng nhau
3. **Code reuse**: Utilities, types, components dùng chung không cần versioning phức tạp
4. **Simplified CI/CD**: Single pipeline cho testing, building, deploying
5. **Developer experience**: Single `pnpm install` và unified tooling

**Trade-offs:**

- Repository lớn hơn (chấp nhận được ở scale này)
- Cần kỷ luật để maintain package boundaries
- Single build pipeline có thể chậm hơn (mitigated by Turborepo caching)

## Tại sao Monolith-First thay vì Microservices

**Lý do:**

1. **Team size**: Team nhỏ đến trung bình (1-5 engineers) - microservices thêm operational overhead
2. **Deployment simplicity**: Single deployable unit giảm coordination complexity
3. **Transaction boundaries**: Restaurant operations cần strong consistency (orders, payments)
4. **Premature optimization**: Microservices có thể extract sau khi identify bottlenecks
5. **Database transactions**: Cross-service transactions phức tạp; monolith cho phép ACID guarantees

**Migration path:**

- Extract services chỉ khi:
  - Identify rõ performance bottlenecks
  - Team > 10 engineers
  - Different scaling requirements (ví dụ: real-time notifications vs batch reporting)

## Tiến hóa kiến trúc

### Phase 1 – Monolith DDD chuẩn

- Tất cả bounded contexts trong một NestJS app
- Shared database với tenant isolation
- Synchronous communication giữa contexts
- Single deployment unit

### Phase 2 – Event-driven monolith

- Các bounded contexts giao tiếp qua event nội bộ
- Outbox pattern cho event publishing
- Idempotency handling
- Vẫn single deployment nhưng loose coupling hơn

### Phase 3 – Selective service extraction

- Tách services khi cần:
  - Notification service (high volume, async)
  - Reporting service (different scaling needs)
  - Payment gateway integration (external dependency)
- Message queue cho inter-service communication
- Eventual consistency giữa services
