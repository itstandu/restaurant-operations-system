# Restaurant Operations System - Technical Architecture Documentation

## 1. System Overview

### Purpose

The Restaurant Operations System is a multi-tenant SaaS platform designed to digitize restaurant operations through QR-based table ordering. The system enables restaurants to manage their operations, menus, orders, and staff while providing customers with a seamless ordering experience via QR codes.

### Core Problems Solved

1. **Multi-tenant isolation**: Each restaurant operates as an independent tenant with complete data isolation
2. **QR-based ordering**: Customers scan QR codes at tables to place orders without direct staff interaction
3. **Role-based access control**: Granular permissions allowing restaurant owners to customize access per role
4. **Order lifecycle management**: Complete state machine for order processing from creation to settlement
5. **Kitchen workflow**: Real-time order visibility for kitchen staff with status updates
6. **Centralized administration**: Super Admin manages platform-wide settings while Tenant Admins manage their own operations

### Target Scale Assumptions

- **Tenants**: Designed for 1,000+ restaurants (multi-tenant SaaS model)
- **Concurrent users per tenant**: 50-200 users (staff + customers)
- **Orders per day per tenant**: 100-1,000 orders
- **Peak load**: 10,000+ concurrent orders across all tenants during peak hours
- **Database**: Single PostgreSQL instance with read replicas for scaling
- **API**: Stateless NestJS application, horizontally scalable

## 2. High-Level Architecture

### Monorepo Structure

```
restaurant-operations-system/
├── apps/
│   ├── api/              # NestJS backend API
│   └── admin/            # Next.js admin frontend
└── packages/
    ├── api/              # Shared API types, DTOs, entities
    ├── ui/               # Shared React components
    ├── eslint-config/    # Shared ESLint configurations
    └── typescript-config/ # Shared TypeScript configurations
```

### Logical Separation of Concerns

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
- **@repo/eslint-config**: Shared linting rules
- **@repo/typescript-config**: Shared TypeScript compiler configurations

### Why Monorepo Instead of Multi-Repo

**Advantages:**

1. **Type safety**: Shared types between frontend and backend prevent API contract mismatches
2. **Atomic changes**: API changes and frontend updates can be committed together
3. **Code reuse**: Common utilities, types, and components shared without versioning complexity
4. **Simplified CI/CD**: Single pipeline for testing, building, and deploying related changes
5. **Developer experience**: Single `pnpm install` and unified tooling (ESLint, Prettier, TypeScript)

**Trade-offs:**

- Larger repository size (acceptable for this scale)
- Requires discipline to maintain package boundaries
- Single build pipeline can be slower than parallel builds (mitigated by Turborepo caching)

### Why Monolith-First Instead of Microservices

**Decision rationale:**

1. **Team size**: Small to medium team (1-5 engineers) - microservices add operational overhead
2. **Deployment simplicity**: Single deployable unit reduces coordination complexity
3. **Transaction boundaries**: Restaurant operations require strong consistency (orders, payments, inventory)
4. **Premature optimization**: Microservices can be extracted later when actual bottlenecks are identified
5. **Database transactions**: Cross-service transactions are complex; monolith allows ACID guarantees

**Future migration path:**

- Extract services only when:
  - Clear performance bottlenecks identified
  - Team grows beyond 10 engineers
  - Different scaling requirements emerge (e.g., real-time notifications vs batch reporting)

## 3. Multi-Tenant Design

### Definition of Tenant

A **tenant** represents a single restaurant organization. Each tenant:

- Has its own isolated data namespace
- Manages its own users, roles, and permissions
- Operates independently from other tenants
- Has a Tenant Admin who manages tenant-specific settings

### Tenant Isolation Strategy

**Row-level security (RLS) via application-level filtering:**

All tenant-scoped tables include a `tenantId` column. Every database query automatically filters by the current tenant's ID. This approach is chosen over:

- **Separate databases**: Too expensive at scale, complex migrations
- **Schema-per-tenant**: PostgreSQL schema limit (~64K), complex management
- **Shared tables with tenantId**: Chosen approach - simple, scalable, performant with proper indexing

**Implementation pattern:**

```typescript
// Every service method includes tenant context
async findAll(tenantId: string): Promise<Order[]> {
  return this.prisma.order.findMany({
    where: { tenantId, deletedAt: null }
  });
}
```

**Enforcement:**

- Tenant context extracted from JWT token in authentication guard
- Tenant context stored in request-scoped service/guard
- Database queries fail-safe: if tenantId is missing, query returns empty
- Middleware validates tenantId presence before reaching controllers

### How Tenant Context is Resolved

**Request lifecycle:**

1. **Authentication**: JWT token contains `tenantId` and `userId`
2. **Guard extraction**: `TenantGuard` extracts `tenantId` from token
3. **Request context**: Tenant ID stored in `Request.tenantId` (custom property)
4. **Service layer**: Services receive `tenantId` via dependency injection or method parameter
5. **Database queries**: Prisma queries automatically include `tenantId` filter

**Super Admin exception:**

- Super Admin tokens contain `tenantId: null`
- Super Admin can access any tenant's data (for support/debugging)
- Explicit tenant selection required: `?tenantId=xxx` query parameter

### Data Access Rules and Enforcement

**Rules:**

1. **Tenant users**: Can only access their own tenant's data
2. **Super Admin**: Can access any tenant's data with explicit tenant selection
3. **Cross-tenant access**: Explicitly forbidden - no API endpoints allow cross-tenant operations
4. **Soft deletes**: Deleted records remain in database but filtered by `deletedAt IS NULL`

**Enforcement layers:**

- **Authentication Guard**: Validates JWT and extracts tenant context
- **Authorization Guard**: Validates user has permission for requested action
- **Service layer**: All queries include tenant filter
- **Database constraints**: Foreign keys include `tenantId` to prevent cross-tenant references

### Common Multi-Tenant Failure Cases and Mitigations

**1. Tenant data leakage**

- **Risk**: Query missing tenantId filter returns all tenants' data
- **Mitigation**: Type-safe Prisma client wrapper that requires tenantId parameter
- **Mitigation**: Automated tests that verify empty results when tenantId mismatches

**2. Super Admin accidentally accessing wrong tenant**

- **Risk**: Super Admin forgets to specify tenantId
- **Mitigation**: Super Admin endpoints require explicit `tenantId` query parameter
- **Mitigation**: Audit logging for all Super Admin data access

**3. Performance degradation with many tenants**

- **Risk**: Queries slow down as tenant count grows
- **Mitigation**: Composite indexes on `(tenantId, deletedAt, createdAt)` for common queries
- **Mitigation**: Connection pooling and query optimization
- **Future**: Read replicas for reporting queries

**4. Tenant isolation in caching**

- **Risk**: Redis cache keys collide between tenants
- **Mitigation**: All cache keys prefixed with `tenant:{tenantId}:`
- **Mitigation**: Cache invalidation scoped to tenant

## 4. Authentication & Authorization

### Authentication Flow

**JWT-based authentication:**

1. **Login**: User provides email/password → API validates → Returns JWT token
2. **Token contents**:
   ```json
   {
     "userId": "uuid",
     "tenantId": "uuid" | null,  // null for Super Admin
     "email": "user@example.com",
     "roles": ["admin", "waiter"],
     "permissions": ["order:create", "menu:update"],
     "iat": 1234567890,
     "exp": 1234571490
   }
   ```
3. **Request**: Client includes token in `Authorization: Bearer <token>` header
4. **Validation**: NestJS guard validates token signature and expiration
5. **Context**: User and tenant context extracted and stored in request object

**Refresh tokens** (future):

- Long-lived refresh tokens stored in HTTP-only cookies
- Short-lived access tokens (15 minutes) in memory
- Automatic refresh on 401 responses

### RBAC Model

**Role hierarchy:**

```
Super Admin (platform-level)
  └─ Tenant Admin (tenant-level)
      ├─ Manager
      ├─ Waiter
      ├─ Kitchen Staff
      └─ Cashier
```

**Role definitions:**

- **Super Admin**: Platform-wide access, manages tenants
- **Tenant Admin**: Full access within their tenant, manages users/roles
- **Manager**: Can view reports, manage menu, manage orders
- **Waiter**: Can create orders, update order status, view assigned tables
- **Kitchen Staff**: Can view orders, update kitchen status
- **Cashier**: Can process payments, view orders

**Role customization:**

- Each tenant can create custom roles
- Each role has a set of permissions
- Permissions are resource + action pairs (e.g., `order:create`, `menu:update`)

### Permission Model (Resource + Action)

**Format**: `{resource}:{action}`

**Resources:**

- `order`: Order management
- `menu`: Menu items and categories
- `table`: Table management
- `user`: User management (within tenant)
- `role`: Role management (within tenant)
- `payment`: Payment processing
- `report`: Reports and analytics

**Actions:**

- `create`: Create new resource
- `read`: View resource
- `update`: Modify resource
- `delete`: Soft delete resource
- `manage`: Full CRUD + special actions

**Examples:**

- `order:create` - Can create orders
- `order:update` - Can update order details
- `menu:manage` - Full menu management
- `user:read` - Can view users (but not modify)

**Permission inheritance:**

- `manage` implies all actions (`create`, `read`, `update`, `delete`)
- Roles can have multiple permissions
- Permissions checked at controller/endpoint level

### Role Customization Per Tenant

**Tenant-specific roles:**

- Each tenant defines their own roles (beyond system defaults)
- Tenant Admin can create roles like "Head Chef", "Bar Manager", etc.
- Each custom role assigned specific permissions
- Users can have multiple roles (permission union)

**System roles vs custom roles:**

- System roles (Waiter, Kitchen Staff) have default permissions but can be modified
- Custom roles start with empty permissions, Tenant Admin adds as needed
- System roles cannot be deleted, only disabled

### Super Admin vs Tenant Admin Boundary

**Super Admin capabilities:**

- Create/delete tenants
- View all tenants' data (with explicit tenant selection)
- Manage platform-wide settings
- Access audit logs across all tenants
- Cannot modify tenant-specific data (only view)

**Tenant Admin capabilities:**

- Full CRUD within their tenant
- Manage users, roles, permissions
- Configure tenant settings (menu, tables, etc.)
- Cannot access other tenants' data
- Cannot modify platform settings

**Boundary enforcement:**

- Separate authentication endpoints for Super Admin vs Tenant Admin
- Different JWT token types (claim: `isSuperAdmin: true`)
- Guards check token type before allowing access
- Tenant Admin endpoints reject requests with `tenantId: null`

## 5. Core Domain Modules

### User & Identity

**Responsibility:**

- User account management
- Authentication and session management
- User profile management
- Password reset and email verification

**Key entities:**

- `User`: id, email, passwordHash, tenantId, firstName, lastName, isActive, createdAt, updatedAt, deletedAt
- `UserRole`: userId, roleId (many-to-many)
- `Session`: userId, tokenHash, expiresAt, ipAddress, userAgent

**Key workflows:**

1. **User registration**: Email verification required, Tenant Admin approval for some roles
2. **Login**: Email/password → JWT token generation
3. **Password reset**: Email link → Token validation → Password update
4. **Role assignment**: Tenant Admin assigns roles to users

**Important constraints:**

- Email must be unique within tenant (can be reused across tenants)
- Users belong to exactly one tenant (except Super Admin)
- Soft delete: Users marked as deleted, not removed from database
- Password requirements: Minimum 8 characters, complexity rules

### Tenant & Organization

**Responsibility:**

- Tenant lifecycle management
- Tenant configuration and settings
- Subscription and billing (conceptual)

**Key entities:**

- `Tenant`: id, name, slug, isActive, subscriptionTier, createdAt, updatedAt
- `TenantSettings`: tenantId, timezone, currency, locale, businessHours

**Key workflows:**

1. **Tenant creation**: Super Admin creates tenant → Initial Tenant Admin user created
2. **Tenant configuration**: Tenant Admin sets timezone, currency, business hours
3. **Tenant suspension**: Super Admin can suspend tenant (blocks all access)

**Important constraints:**

- Tenant slug must be globally unique
- Tenant cannot be deleted if it has orders (data retention)
- Tenant settings have defaults but can be customized

### Role & Permission

**Responsibility:**

- Role definitions and management
- Permission assignment to roles
- Dynamic permission checking

**Key entities:**

- `Role`: id, tenantId, name, description, isSystemRole, createdAt, updatedAt
- `Permission`: id, resource, action, description
- `RolePermission`: roleId, permissionId (many-to-many)

**Key workflows:**

1. **Role creation**: Tenant Admin creates role → Assigns permissions
2. **Permission assignment**: Add/remove permissions from role
3. **Permission check**: Guard checks if user's roles include required permission

**Important constraints:**

- System roles cannot be deleted, only disabled
- Permissions are predefined (resource:action pairs)
- Role names must be unique within tenant
- Users must have at least one role

### Menu Management

**Responsibility:**

- Menu item and category management
- Pricing and availability
- Menu versioning (future)

**Key entities:**

- `Category`: id, tenantId, name, displayOrder, isActive, createdAt, updatedAt
- `MenuItem`: id, tenantId, categoryId, name, description, price, imageUrl, isAvailable, createdAt, updatedAt, deletedAt
- `MenuItemVariant`: id, menuItemId, name, priceModifier (e.g., "Large +$2")

**Key workflows:**

1. **Category creation**: Tenant Admin creates category → Sets display order
2. **Menu item creation**: Add item to category → Set price and availability
3. **Availability toggle**: Kitchen can mark items as unavailable (out of stock)
4. **Price update**: Historical orders preserve original price

**Important constraints:**

- Menu items belong to exactly one category
- Price changes do not affect existing orders
- Soft delete: Items removed from menu but preserved in order history
- Availability is real-time (can change during order processing)

### Table & QR Management

**Responsibility:**

- Physical table management
- QR code generation and association
- Table status tracking

**Key entities:**

- `Table`: id, tenantId, number, capacity, qrCode, isActive, currentOrderId (nullable), createdAt, updatedAt
- `QRCode`: id, tenantId, tableId, code (unique), expiresAt (nullable), createdAt

**Key workflows:**

1. **Table creation**: Tenant Admin creates table → System generates QR code
2. **QR code scanning**: Customer scans → Redirected to ordering interface with table context
3. **Table status**: Table marked as occupied when order created, cleared when order completed
4. **QR regeneration**: Tenant Admin can regenerate QR code (invalidates old code)

**Important constraints:**

- QR codes are unique globally (UUID-based)
- One table can have one active QR code at a time
- QR codes do not expire by default (can be set to expire for security)
- Table numbers must be unique within tenant

### Order Lifecycle

**Responsibility:**

- Order creation and management
- Order state transitions
- Order item management

**Key entities:**

- `Order`: id, tenantId, tableId, userId (waiter), status, totalAmount, createdAt, updatedAt, completedAt, deletedAt
- `OrderItem`: id, orderId, menuItemId, quantity, unitPrice, subtotal, specialInstructions, status
- `OrderStatusHistory`: id, orderId, status, changedBy, changedAt, notes

**Key workflows:**

1. **Order creation**: Customer or waiter creates order → Items added → Status: PENDING
2. **Order confirmation**: Waiter confirms order → Status: CONFIRMED → Sent to kitchen
3. **Kitchen processing**: Kitchen updates item status → Status: PREPARING → READY
4. **Order completion**: All items ready → Status: COMPLETED → Available for payment
5. **Order cancellation**: Can cancel before confirmation → Status: CANCELLED

**Important constraints:**

- Orders cannot be modified after CONFIRMED status (only cancelled)
- Order total calculated from items at time of creation (price changes don't affect)
- Each order belongs to one table
- Order items preserve menu item details (snapshot)

### Kitchen Workflow

**Responsibility:**

- Real-time order visibility for kitchen
- Item-level status updates
- Kitchen display system integration (future)

**Key entities:**

- `KitchenDisplay`: id, tenantId, name, location (conceptual)
- `OrderItemStatus`: PENDING, PREPARING, READY, SERVED

**Key workflows:**

1. **Order received**: Order with CONFIRMED status appears in kitchen display
2. **Item preparation**: Kitchen staff marks item as PREPARING
3. **Item ready**: Kitchen marks item as READY → Notification to waiter
4. **Item served**: Waiter marks item as SERVED → Removed from kitchen display

**Important constraints:**

- Kitchen can only update item status, not order details
- Items appear in kitchen display sorted by creation time (FIFO)
- Kitchen cannot cancel orders (only waiter/admin)
- Real-time updates via WebSocket (future) or polling

### Payment / Settlement (Conceptual)

**Responsibility:**

- Payment processing
- Settlement and reconciliation
- Payment method management

**Key entities (conceptual):**

- `Payment`: id, orderId, amount, method, status, transactionId, processedAt
- `PaymentMethod`: id, tenantId, name, isActive (CASH, CARD, MOBILE_PAYMENT)

**Key workflows (conceptual):**

1. **Payment initiation**: Order marked as COMPLETED → Payment created
2. **Payment processing**: Cashier processes payment → Status: PAID
3. **Settlement**: End of day reconciliation → Generate settlement report

**Important constraints:**

- Payment amount must match order total
- Payments are immutable once processed
- Multiple payment methods per order supported (split payment)

## 6. Order State Machine

### All Order States

```
PENDING → CONFIRMED → PREPARING → READY → COMPLETED → PAID
   ↓         ↓
CANCELLED  CANCELLED
```

**State definitions:**

- **PENDING**: Order created, items added, awaiting confirmation
- **CONFIRMED**: Order confirmed by waiter, sent to kitchen
- **PREPARING**: At least one item is being prepared
- **READY**: All items ready, awaiting service
- **COMPLETED**: Order served, ready for payment
- **PAID**: Payment processed, order closed
- **CANCELLED**: Order cancelled (can happen from PENDING or CONFIRMED)

### Allowed Transitions

**From PENDING:**

- → CONFIRMED (by waiter/admin)
- → CANCELLED (by customer/waiter/admin)

**From CONFIRMED:**

- → PREPARING (automatic when first item marked as preparing)
- → CANCELLED (by waiter/admin only)

**From PREPARING:**

- → READY (when all items ready)
- → CANCELLED (by admin only, rare)

**From READY:**

- → COMPLETED (when all items served)

**From COMPLETED:**

- → PAID (when payment processed)

**From CANCELLED:**

- No transitions (terminal state)

**From PAID:**

- No transitions (terminal state)

### Who Can Perform Each Transition

**PENDING → CONFIRMED:**

- Waiter (with `order:update` permission)
- Tenant Admin
- Manager

**PENDING → CANCELLED:**

- Customer (own order, within time limit)
- Waiter
- Tenant Admin
- Manager

**CONFIRMED → CANCELLED:**

- Waiter (with `order:cancel` permission)
- Tenant Admin
- Manager

**CONFIRMED → PREPARING:**

- Automatic (system transition when first item status changes)

**PREPARING → READY:**

- Automatic (system transition when all items ready)

**READY → COMPLETED:**

- Waiter (with `order:update` permission)
- System (auto-transition after timeout, future)

**COMPLETED → PAID:**

- Cashier (with `payment:process` permission)
- Tenant Admin

### Why a State Machine is Required

**Business reasons:**

1. **Order integrity**: Prevents invalid state transitions (e.g., cannot pay before order ready)
2. **Audit trail**: State history provides accountability and debugging
3. **Workflow enforcement**: Ensures orders follow correct business process
4. **Role-based actions**: Different roles can perform different transitions

**Technical reasons:**

1. **Data consistency**: State machine enforces valid transitions at database level
2. **Concurrency safety**: Prevents race conditions (e.g., two waiters confirming same order)
3. **Event sourcing ready**: State transitions can be events for future event sourcing
4. **Testing**: Easy to test all valid/invalid transitions

**Implementation:**

- State transitions validated in service layer
- Database constraints prevent invalid states
- State history table tracks all transitions with timestamps and actors

## 7. Data Model Overview

### Key Tables and Relationships

**Core tables:**

```
Tenant (1) ──< (many) User
Tenant (1) ──< (many) Role
Tenant (1) ──< (many) Table
Tenant (1) ──< (many) Category
Tenant (1) ──< (many) Order

User (many) >──< (many) Role (via UserRole)
Role (many) >──< (many) Permission (via RolePermission)

Category (1) ──< (many) MenuItem
MenuItem (1) ──< (many) MenuItemVariant

Table (1) ──< (many) Order
Table (1) ──< (1) QRCode

Order (1) ──< (many) OrderItem
Order (1) ──< (many) OrderStatusHistory
OrderItem (many) ──< (1) MenuItem

Order (1) ──< (many) Payment (conceptual)
```

**Key relationships:**

- All tenant-scoped tables have `tenantId` foreign key
- Orders reference tables and users (waiter)
- Order items reference menu items (snapshot, not live reference)
- Many-to-many relationships use junction tables

### Tenant Scoping Strategy

**Pattern: Every tenant-scoped table includes:**

- `tenantId UUID NOT NULL` - Foreign key to Tenant
- Composite indexes on `(tenantId, deletedAt, createdAt)` for common queries
- Foreign key constraint: `FOREIGN KEY (tenantId) REFERENCES Tenant(id)`

**Non-tenant tables:**

- `Tenant` - No tenantId (top-level)
- `Permission` - Global permissions, not tenant-scoped
- `Session` - User sessions (scoped via userId → tenantId)

**Query pattern:**

```sql
-- All queries include tenant filter
SELECT * FROM Order
WHERE tenantId = $1
  AND deletedAt IS NULL
ORDER BY createdAt DESC;
```

### Soft Delete Strategy

**Why soft delete:**

- Data retention for legal/compliance
- Order history preservation
- Audit trail completeness
- Ability to restore accidentally deleted data

**Implementation:**

- All tenant-scoped tables include `deletedAt TIMESTAMP NULL`
- `deletedAt IS NULL` means active record
- `deletedAt IS NOT NULL` means deleted record
- Deleted records excluded from all queries by default

**Cascade behavior:**

- Soft delete order → Soft delete order items
- Soft delete menu item → Does NOT affect existing orders (items preserved)
- Soft delete user → User cannot login, but orders preserved

**Hard delete:**

- Only Super Admin can hard delete (for GDPR compliance)
- Hard delete removes record permanently
- Requires explicit confirmation and audit log

### Audit Logging Strategy

**What is logged:**

- All state transitions (order status changes)
- User creation/deletion
- Role/permission changes
- Menu item price changes
- Payment processing

**Implementation:**

- Dedicated `AuditLog` table: id, tenantId, userId, action, resourceType, resourceId, changes (JSONB), ipAddress, userAgent, createdAt
- Changes stored as JSONB diff (before/after)
- Immutable: Audit logs never modified or deleted

**Retention:**

- Audit logs retained for 7 years (compliance)
- Older logs archived to cold storage (future)

**Access:**

- Tenant Admin can view audit logs for their tenant
- Super Admin can view all audit logs
- Audit logs read-only (no modifications)

## 8. API Design Principles

### REST Conventions

**Resource naming:**

- Plural nouns: `/api/orders`, `/api/menu-items`
- Nested resources: `/api/orders/{orderId}/items`
- No verbs in URLs (use HTTP methods)

**HTTP methods:**

- `GET`: Read resource(s)
- `POST`: Create resource
- `PATCH`: Partial update
- `PUT`: Full replacement (rarely used)
- `DELETE`: Soft delete

**Status codes:**

- `200 OK`: Successful GET, PATCH, DELETE
- `201 Created`: Successful POST
- `204 No Content`: Successful DELETE (no body)
- `400 Bad Request`: Validation errors
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Valid token but insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: State conflict (e.g., order already confirmed)
- `422 Unprocessable Entity`: Business rule violation
- `500 Internal Server Error`: Server error

### Error Response Format

**Standard error structure:**

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Email must be a valid email address"
    }
  ],
  "timestamp": "2026-01-31T10:00:00Z",
  "path": "/api/users"
}
```

**Error types:**

- **Validation errors**: Field-level errors with `errors` array
- **Business logic errors**: Single `message` describing the issue
- **Authentication errors**: `401` with message "Unauthorized"
- **Authorization errors**: `403` with message "Forbidden: insufficient permissions"

### Validation Strategy

**Layers:**

1. **DTO validation**: Class-validator decorators on DTOs
2. **Business logic validation**: Service layer checks business rules
3. **Database constraints**: Foreign keys, unique constraints, check constraints

**Validation rules:**

- Email format validation
- Required fields
- String length limits
- Numeric ranges (price > 0)
- Enum values (order status)

**Error handling:**

- Validation errors return `400` with detailed field errors
- Business rule violations return `422` with descriptive message
- Database constraint violations caught and converted to user-friendly errors

### Idempotency Handling

**Idempotent operations:**

- `GET`: Always idempotent
- `PATCH`: Idempotent (applying same patch twice has same effect)
- `DELETE`: Idempotent (deleting already-deleted resource returns success)

**Non-idempotent operations:**

- `POST`: Not idempotent (creates new resource each time)

**Idempotency for POST (future):**

- Client sends `Idempotency-Key` header
- Server stores key → response mapping
- Duplicate requests return cached response
- Key expires after 24 hours

### Versioning Approach

**Current: No versioning (MVP)**

- API changes are breaking changes
- All clients must update simultaneously

**Future: URL versioning**

- `/api/v1/orders`, `/api/v2/orders`
- Maintain multiple versions during migration period
- Deprecate old versions after migration window

**Alternative considered: Header versioning**

- Rejected: Less discoverable, harder to test
- URL versioning is explicit and clear

## 9. Non-Functional Requirements

### Security Considerations

**Authentication:**

- JWT tokens with 15-minute expiration (future: refresh tokens)
- Password hashing with bcrypt (cost factor 12)
- Rate limiting on login endpoints (prevent brute force)

**Authorization:**

- Permission checks on every endpoint
- Tenant isolation enforced at database query level
- Super Admin access requires explicit tenant selection

**Data protection:**

- HTTPS only (TLS 1.3)
- Sensitive data (passwords, payment info) never logged
- SQL injection prevention via Prisma (parameterized queries)
- XSS prevention via input sanitization

**API security:**

- CORS configured for known origins only
- Rate limiting per IP (100 requests/minute)
- Request size limits (10MB max)

### Performance Considerations

**Database:**

- Composite indexes on `(tenantId, deletedAt, createdAt)` for common queries
- Index on `(orderId, status)` for order status queries
- Connection pooling (20 connections per instance)
- Query optimization: Avoid N+1 queries via Prisma includes

**Caching (future):**

- Redis for frequently accessed data:
  - Menu items (cache 5 minutes)
  - User permissions (cache 15 minutes, invalidate on role change)
  - Tenant settings (cache 1 hour)

**API:**

- Pagination on list endpoints (default 20, max 100)
- Field selection: `?fields=id,name,price` (future)
- Compression: gzip responses > 1KB

**Frontend:**

- Next.js static generation for public pages
- API response caching (stale-while-revalidate)
- Image optimization via Next.js Image component

### Scalability Assumptions

**Horizontal scaling:**

- API: Stateless NestJS app, can scale to N instances
- Database: Single PostgreSQL instance, read replicas for scaling reads
- Load balancer: Round-robin or least-connections

**Vertical scaling:**

- Database: Can scale to 64GB RAM, 16 CPU cores
- API: Can scale to 8GB RAM, 4 CPU cores per instance

**Limits:**

- **Tenants**: 1,000+ tenants supported
- **Concurrent users**: 10,000+ concurrent users
- **Orders per second**: 100+ orders/second (peak)
- **Database size**: 100GB+ (with proper archiving)

**Bottlenecks:**

- Database write capacity (mitigated by read replicas for reporting)
- WebSocket connections (future: Redis pub/sub for horizontal scaling)

### Consistency vs Availability Trade-offs

**Strong consistency (CP):**

- Order creation: Must be consistent (cannot lose orders)
- Payment processing: Must be consistent (cannot double-charge)
- Role/permission changes: Eventually consistent acceptable (cache invalidation)

**Eventual consistency (AP):**

- Menu availability updates: Eventually consistent (cache refresh)
- Real-time order status: Eventually consistent (WebSocket updates may be delayed)

**Partition tolerance:**

- System designed to handle network partitions
- Database replication for high availability
- API instances can operate independently (stateless)

**Trade-off decisions:**

- **Orders**: Strong consistency (cannot lose data)
- **Menu updates**: Eventual consistency acceptable (cache refresh)
- **Real-time features**: Best-effort delivery (WebSocket with reconnection)

## 10. Minimal Viable Feature Set (MVP)

### What MUST Exist

**Core functionality:**

1. **Multi-tenant isolation**: Complete tenant data isolation
2. **Authentication**: JWT-based auth for Super Admin and Tenant Admin
3. **User management**: Tenant Admin can create/manage users
4. **Role & permissions**: Basic RBAC with predefined roles
5. **Menu management**: CRUD for categories and menu items
6. **Table management**: Create tables with QR codes
7. **Order creation**: Create orders with items
8. **Order state machine**: Basic state transitions (PENDING → CONFIRMED → COMPLETED)
9. **Kitchen workflow**: View orders, update item status

**Non-functional:**

- Database migrations (Prisma)
- Basic error handling
- Input validation
- Tenant context resolution

### What is Intentionally Deferred

**Authentication:**

- Refresh tokens (MVP uses long-lived JWTs)
- OAuth/SSO integration
- Two-factor authentication

**Authorization:**

- Custom roles (MVP has predefined roles only)
- Permission inheritance/groups
- Time-based permissions

**Order management:**

- Split payments
- Order modifications after confirmation
- Order scheduling (future orders)
- Order history search/filtering

**Kitchen:**

- Real-time WebSocket updates (MVP uses polling)
- Kitchen display system integration
- Prep time estimation

**Payments:**

- Payment processing (conceptual in MVP)
- Multiple payment methods
- Refunds
- Settlement reports

**Reporting:**

- Analytics dashboard
- Sales reports
- Inventory reports
- Staff performance metrics

**Advanced features:**

- Menu versioning
- Promotions/discounts
- Customer accounts/loyalty
- Multi-location support (one tenant, multiple locations)

### Clear Boundaries of MVP

**MVP scope:**

- Single restaurant per tenant (no multi-location)
- Basic order flow (create → confirm → complete)
- Simple kitchen workflow (view → update status)
- No payment processing (manual settlement)
- No real-time updates (polling-based)
- Predefined roles only (no custom roles)

**Post-MVP priorities:**

1. Payment processing integration
2. Real-time WebSocket updates
3. Custom roles and permissions
4. Reporting and analytics
5. Mobile app for customers

## 11. Future Extensions

### What Can Be Added Without Architectural Rewrite

**Features that fit current architecture:**

1. **Custom roles**: Extend Role table, add UI for role creation
2. **Payment processing**: Add Payment table, integrate payment gateway
3. **Real-time updates**: Add WebSocket support, Redis pub/sub for scaling
4. **Reporting**: Add read-only reporting endpoints, use read replicas
5. **Menu versioning**: Add version field to MenuItem, track changes
6. **Promotions**: Add Promotion table, apply discounts at order creation
7. **Customer accounts**: Add Customer table, link to orders
8. **Multi-location**: Add Location table, scope tables/orders to location

**Scaling improvements:**

- Read replicas for reporting queries
- Redis caching layer
- CDN for static assets
- Database connection pooling optimization

**Operational improvements:**

- Comprehensive logging (Winston/Pino)
- Metrics collection (Prometheus)
- Distributed tracing (OpenTelemetry)
- Health check endpoints

### What Would Require Redesign

**Microservices migration:**

- **When**: Team > 10 engineers, clear service boundaries identified
- **How**: Extract services (orders, payments, notifications) with message queue
- **Impact**: Requires distributed transaction handling, eventual consistency

**Event sourcing:**

- **When**: Need complete audit trail, time-travel debugging
- **How**: Store events instead of current state, rebuild state from events
- **Impact**: Major rewrite of data access layer

**Multi-region deployment:**

- **When**: Need low latency globally, data residency requirements
- **How**: Multi-region database replication, regional API instances
- **Impact**: Requires conflict resolution, eventual consistency handling

**GraphQL API:**

- **When**: Frontend needs flexible queries, reduce over-fetching
- **How**: Add GraphQL layer on top of REST API
- **Impact**: Requires GraphQL schema design, resolver implementation

**CQRS (Command Query Responsibility Segregation):**

- **When**: Read and write workloads diverge significantly
- **How**: Separate read models from write models
- **Impact**: Requires event bus, read model synchronization

## Appendix: Technology Stack

**Backend:**

- NestJS 11.x (Node.js framework)
- Prisma 7.x (ORM)
- PostgreSQL 16 (database)
- JWT (authentication)
- TypeScript 5.x

**Frontend:**

- Next.js 16.x (React framework)
- React 19.x
- TypeScript 5.x

**Infrastructure:**

- Docker & Docker Compose
- Turborepo (monorepo tooling)
- pnpm (package manager)

**Development:**

- ESLint (linting)
- Prettier (formatting)
- Husky (git hooks)
- TypeScript (type checking)

**Future considerations:**

- Redis (caching, pub/sub)
- WebSocket (real-time updates)
- Payment gateway integration
- Monitoring (Prometheus, Grafana)
- Logging (Winston/Pino, ELK stack)
