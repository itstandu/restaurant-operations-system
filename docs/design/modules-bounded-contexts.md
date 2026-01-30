# Modules & Bounded Contexts

Tổng quan các bounded contexts và modules trong hệ thống.

## Bounded Contexts

### 1. IAM (Identity & Access Management)

**Responsibility**: Quản lý users, authentication, authorization

**Modules**:

- Tenant Module
- User Module
- Authentication Module
- Role & Permission Module

**Dependencies**: None (foundation context)

**Events Published**: UserCreated, UserActivated, RoleCreated, PermissionGranted

### 2. Menu Management

**Responsibility**: Quản lý menu items và categories

**Modules**:

- Category Module
- Menu Item Module
- Menu Item Variant Module

**Dependencies**: IAM (cho authorization)

**Events Published**: MenuItemCreated, MenuItemUpdated, MenuItemUnavailable

### 3. Table & QR

**Responsibility**: Quản lý tables và QR codes

**Modules**:

- Table Module
- QR Code Module

**Dependencies**: IAM (cho authorization)

**Events Published**: TableCreated, TableOccupied, TableAvailable, QRCodeGenerated

### 4. Order Management

**Responsibility**: Quản lý order lifecycle và state machine

**Modules**:

- Order Module
- Order Item Module
- Order State Machine Module

**Dependencies**: Menu Management, Table & QR, IAM

**Events Published**: OrderCreated, OrderConfirmed, OrderCancelled, OrderCompleted, OrderPaid

### 5. Kitchen Workflow

**Responsibility**: Kitchen display và workflow

**Modules**:

- Kitchen Display Module
- Order Item Status Module

**Dependencies**: Order Management

**Events Published**: OrderItemStatusChanged

### 6. Payment

**Responsibility**: Payment processing và settlement

**Modules**:

- Payment Module
- Settlement Module

**Dependencies**: Order Management, IAM

**Events Published**: PaymentProcessed, PaymentFailed

## Module Structure

Mỗi module trong bounded context có cấu trúc:

```
Module/
├── entities/          # Domain entities
├── dto/              # Data Transfer Objects
├── services/         # Business logic
├── repositories/     # Data access
├── controllers/      # API endpoints
└── module.ts         # NestJS module definition
```

## Cross-Context Communication

### Synchronous (Direct calls)

- Order Management → Menu Management: Lấy menu item details
- Order Management → Table & QR: Link order với table
- Order Management → IAM: Validate permissions

### Asynchronous (Events)

- Menu Management → Order Management: MenuItemUnavailable event
- Order Management → Table & QR: TableOccupied/TableAvailable events
- Order Management → Kitchen Workflow: OrderConfirmed event
- Order Management → Payment: OrderCompleted event

## Data Isolation

Mỗi bounded context có:

- **Own database tables**: Tables riêng với tenantId
- **Own domain logic**: Business rules riêng
- **Own API endpoints**: REST endpoints riêng
- **Shared infrastructure**: Database, Redis, authentication

## Future Extensions

### Notification Context

- **Responsibility**: Gửi notifications (email, SMS, push)
- **Dependencies**: Tất cả contexts (consume events)
- **Events Consumed**: OrderCreated, OrderConfirmed, PaymentProcessed

### Audit Context

- **Responsibility**: Audit logging và history
- **Dependencies**: Tất cả contexts (consume events)
- **Events Consumed**: Tất cả domain events

### Reporting Context

- **Responsibility**: Reports và analytics
- **Dependencies**: Order Management, Payment, Menu Management
- **Read-only**: Chỉ đọc data, không modify
