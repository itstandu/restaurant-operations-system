# Features Overview

Tổng quan và danh sách tất cả tính năng của hệ thống Restaurant Operations System.

## Tính năng theo nhóm

### Core Platform (3 tính năng)

- [Core Platform](./core-platform.md)
  - Tenant management
  - User management
  - Authentication

### Role & Permission (2 tính năng)

- [Role & Permission](./role-permission.md)
  - RBAC với system roles
  - Custom roles và permissions (future)

### Menu Management (3 tính năng)

- [Menu Management](./menu.md)
  - Category management
  - Menu item management
  - Menu item availability

### Table & QR (2 tính năng)

- [Table & QR](./table-qr.md)
  - Table management
  - QR code generation và scanning

### Order Management (5 tính năng)

- [Order Management](./order.md)
  - Order creation
  - Order state machine
  - Order cancellation
  - Order history
  - Order search và filtering

### Kitchen Workflow (3 tính năng)

- [Kitchen Workflow](./kitchen.md)
  - Kitchen display
  - Order item status updates
  - Real-time updates (future)

### Payment & Settlement (2 tính năng)

- [Payment & Settlement](./payment.md)
  - Payment processing (future)
  - Settlement và reconciliation (future)

## Tính năng MVP

**Must have:**

1. ✅ Multi-tenant isolation
2. ✅ JWT authentication
3. ✅ Basic RBAC (system roles)
4. ✅ Menu management (CRUD)
5. ✅ Table management với QR codes
6. ✅ Order creation và basic state machine
7. ✅ Kitchen workflow (view orders, update status)

**Deferred:**

- Refresh tokens
- Custom roles
- Payment processing
- Real-time WebSocket updates
- Advanced reporting
- Customer accounts

## Tính năng tương lai

### High Priority

- Payment processing integration
- Real-time WebSocket updates
- Custom roles và permissions
- Order search và filtering
- Payment reconciliation

### Medium Priority

- Menu versioning
- Promotions/discounts
- Customer accounts
- Order scheduling
- Advanced reporting

### Low Priority

- Multi-location support
- Table reservation system
- Customer loyalty program
- Mobile app for customers

## Tổng cộng

- **MVP**: 7 tính năng core
- **High Priority**: 5 tính năng
- **Medium Priority**: 5 tính năng
- **Low Priority**: 4 tính năng

**Total**: 21 tính năng được tổ chức thành 7 nhóm
