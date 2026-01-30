# Payment Processing

**Mục đích**: Payment processing và settlement

**Domain**: Payment, PaymentMethod, Settlement

## Modules

### 1.1 Payment Module

- **Responsibility**: Process payments cho orders
- **Entities**: Payment, PaymentMethod
- **Services**: PaymentService
- **Repositories**: PaymentRepository
- **APIs**:
  - `POST /api/v1/orders/{id}/pay` - Process payment
  - `GET /api/v1/payments` - List payments
  - `GET /api/v1/payments/{id}` - Chi tiết payment

### 1.2 Settlement Module

- **Responsibility**: Settlement và reconciliation
- **Entities**: Settlement, SettlementItem
- **Services**: SettlementService
- **Repositories**: SettlementRepository
- **APIs**:
  - `GET /api/v1/settlements` - List settlements
  - `POST /api/v1/settlements/generate` - Generate settlement
  - `GET /api/v1/settlements/{id}` - Chi tiết settlement

## Payment Methods

- `CASH`: Tiền mặt
- `CARD`: Thẻ tín dụng/ghi nợ
- `MOBILE_PAYMENT`: Mobile payment (future)

## Payment Status

- `PENDING`: Payment initiated
- `PROCESSING`: Payment processing
- `COMPLETED`: Payment successful
- `FAILED`: Payment failed
- `REFUNDED`: Payment refunded (future)

## Events Published

- `PaymentProcessed` - Payment successful
- `PaymentFailed` - Payment failed
- `SettlementGenerated` - Settlement report generated

## Events Consumed

- `OrderCompleted` (from Order) - Enable payment
- `OrderPaid` (from Order) - Mark order as paid

## Dependencies

- Order Management (cho order details)
- IAM (cho authorization)

## Business Rules

1. **Payment chỉ cho COMPLETED orders**: Chỉ có thể pay orders với status COMPLETED
2. **Payment amount must match order total**: Payment amount phải bằng order total
3. **Payments immutable**: Payments không thể modify sau khi processed
4. **Multiple payment methods**: Hỗ trợ split payment (future)
5. **Settlement daily**: Generate settlement reports daily (future)
