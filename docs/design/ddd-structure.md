# DDD Structure

Cấu trúc Domain-Driven Design cho backend NestJS và frontend Next.js.

## Backend: NestJS DDD Structure

### Cấu trúc DDD trong NestJS

```
apps/api/src/
├── main.ts                          # Application entry point
│
├── {bounded-context}/               # Bounded Context (e.g., iam, order, menu)
│   ├── domain/
│   │   ├── entities/                # Domain entities
│   │   │   └── {entity}.entity.ts
│   │   ├── value-objects/           # Value objects
│   │   │   └── {value-object}.vo.ts
│   │   ├── events/                  # Domain events
│   │   │   └── {event}.event.ts
│   │   └── services/                # Domain services
│   │       └── {service}.domain.service.ts
│   │
│   ├── application/
│   │   ├── services/                 # Application services
│   │   │   └── {service}.service.ts
│   │   ├── dto/                      # Data Transfer Objects
│   │   │   ├── create-{entity}.dto.ts
│   │   │   └── update-{entity}.dto.ts
│   │   └── use-cases/                # Use cases (optional)
│   │       └── {use-case}.use-case.ts
│   │
│   ├── infrastructure/
│   │   ├── persistence/              # Repositories implementation
│   │   │   └── {entity}.repository.ts
│   │   ├── events/                  # Event publishers
│   │   │   └── event-publisher.service.ts
│   │   └── external/                 # External services
│   │       └── {external-service}.service.ts
│   │
│   ├── interfaces/
│   │   └── http/                     # HTTP controllers
│   │       ├── {entity}.controller.ts
│   │       └── dto/                   # Request/Response DTOs
│   │
│   └── {bounded-context}.module.ts   # NestJS module
│
├── shared/                           # Shared code across contexts
│   ├── guards/                       # Guards (auth, tenant, permission)
│   ├── decorators/                   # Custom decorators
│   ├── filters/                      # Exception filters
│   ├── interceptors/                # Interceptors
│   └── pipes/                        # Validation pipes
│
└── app.module.ts                     # Root module
```

### Ví dụ: Order Bounded Context

```
apps/api/src/order/
├── domain/
│   ├── entities/
│   │   ├── order.entity.ts          # Order aggregate root
│   │   └── order-item.entity.ts     # OrderItem entity
│   ├── value-objects/
│   │   └── order-status.vo.ts       # OrderStatus enum
│   ├── events/
│   │   ├── order-created.event.ts
│   │   ├── order-confirmed.event.ts
│   │   └── order-status-changed.event.ts
│   └── services/
│       └── order-state-machine.domain.service.ts
│
├── application/
│   ├── services/
│   │   ├── order.service.ts
│   │   └── order-item.service.ts
│   └── dto/
│       ├── create-order.dto.ts
│       ├── update-order.dto.ts
│       └── order-item.dto.ts
│
├── infrastructure/
│   ├── persistence/
│   │   ├── order.repository.ts
│   │   └── order-item.repository.ts
│   └── events/
│       └── order-event-publisher.service.ts
│
├── interfaces/
│   └── http/
│       ├── order.controller.ts
│       └── dto/
│           └── order-response.dto.ts
│
└── order.module.ts
```

## Frontend: Next.js Structure

### Cấu trúc theo DDD trong Next.js

```
apps/admin/
├── app/                              # Next.js App Router
│   ├── (auth)/                       # Auth routes
│   │   ├── login/
│   │   └── layout.tsx
│   │
│   ├── (dashboard)/                  # Dashboard routes
│   │   ├── layout.tsx
│   │   ├── orders/                   # Order domain
│   │   │   ├── page.tsx
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── components/
│   │   │       ├── order-list.tsx
│   │   │       └── order-card.tsx
│   │   │
│   │   ├── menu/                     # Menu domain
│   │   │   ├── page.tsx
│   │   │   └── components/
│   │   │
│   │   └── tables/                    # Table domain
│   │       ├── page.tsx
│   │       └── components/
│   │
│   └── layout.tsx
│
├── lib/
│   ├── {domain}/                     # Domain logic
│   │   ├── services/                  # Domain services
│   │   ├── hooks/                     # Custom hooks
│   │   └── types/                      # Domain types
│   │
│   ├── api/                           # API client
│   │   ├── client.ts
│   │   └── endpoints/
│   │
│   └── shared/                         # Shared utilities
│       ├── utils/
│       └── constants/
│
└── components/
    ├── ui/                            # UI components (@repo/ui)
    └── shared/                        # Shared components
```

## Domain Layer Rules

### Entities

- **Aggregate Roots**: Order, User, Tenant, MenuItem
- **Entities**: OrderItem, UserRole, RolePermission
- **Value Objects**: OrderStatus, Money, Email, Permission

### Domain Services

- **OrderStateMachineService**: Quản lý state transitions
- **TenantIsolationService**: Đảm bảo tenant isolation
- **PermissionEvaluationService**: Evaluate permissions

### Domain Events

- Published từ domain layer
- Consumed bởi application layer hoặc other contexts
- Immutable và timestamped

## Application Layer Rules

### Application Services

- Orchestrate domain logic
- Transaction boundaries
- Call domain services và repositories
- Publish domain events

### DTOs

- Input DTOs: Validation với class-validator
- Output DTOs: Transform domain entities
- Separate DTOs cho request và response

## Infrastructure Layer Rules

### Repositories

- Implement domain repository interfaces
- Use Prisma cho data access
- Handle tenant isolation
- Map between domain entities và database models

### Event Publishing

- Publish domain events to event bus
- Use Redis pub/sub hoặc message queue
- Ensure at-least-once delivery

## Shared Code

### Guards

- `AuthGuard`: JWT validation
- `TenantGuard`: Tenant context extraction
- `PermissionGuard`: Permission checking

### Decorators

- `@TenantId()`: Extract tenantId từ request
- `@CurrentUser()`: Extract current user
- `@RequirePermission()`: Require permission

### Exception Filters

- Global exception filter
- Transform exceptions to API responses
- Logging và error tracking
