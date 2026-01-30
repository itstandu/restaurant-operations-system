# Bounded Contexts

Chi tiết các bounded contexts trong hệ thống Restaurant Operations System.

## Contexts

- [IAM](./iam.md) - Identity & Access Management
- [Menu Management](./menu.md) - Menu và Category Management
- [Table & QR](./table-qr.md) - Table Management và QR Code
- [Order Management](./order.md) - Order Lifecycle và State Machine
- [Kitchen Workflow](./kitchen.md) - Kitchen Display và Workflow
- [Payment](./payment.md) - Payment Processing và Settlement

## Context Dependencies

```
IAM (foundation)
  ├─ Menu Management
  ├─ Table & QR
  └─ Order Management
      ├─ Kitchen Workflow
      └─ Payment
```

## Communication Patterns

### Synchronous (Direct calls)

- Order Management → Menu Management: Lấy menu item details
- Order Management → Table & QR: Link order với table
- Order Management → IAM: Validate permissions

### Asynchronous (Events)

- Menu Management → Order Management: MenuItemUnavailable
- Order Management → Table & QR: TableOccupied/TableAvailable
- Order Management → Kitchen Workflow: OrderConfirmed
- Order Management → Payment: OrderCompleted
