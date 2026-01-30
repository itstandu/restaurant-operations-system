# Payment Processing - High Priority

## Tổng quan

Payment Processing xử lý thanh toán cho completed orders.

**Timeline**: Sprint 3-4
**Status**: 🔴 Not Started

**Modules:**

- **Payment Module** (1.1) - Payment processing
- **Settlement Module** (1.2) - Settlement và reconciliation

---

## Sprint 3: Payment Core

### Payment Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 3
**Module**: Payment Module

#### Yêu cầu tối thiểu

- [ ] Process payment cho completed orders
- [ ] Multiple payment methods (Cash, Card, Mobile)
- [ ] Payment amount validation (must match order total)
- [ ] Payment status tracking
- [ ] Payment history

#### APIs

- `POST /api/v1/orders/{id}/pay` - Process payment
- `GET /api/v1/payments` - List payments
- `GET /api/v1/payments/{id}` - Chi tiết payment

#### Entities

- Payment, PaymentMethod

#### Services

- PaymentService

#### Repositories

- PaymentRepository

#### Events Published

- `PaymentProcessed`
- `PaymentFailed`

#### Events Consumed

- `OrderCompleted` (from Order) - Enable payment

#### Business Rules

- Payment chỉ có thể process cho orders với status COMPLETED
- Payment amount phải match order total
- Payments immutable sau khi processed

---

## Sprint 4: Settlement

### Settlement Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 4
**Module**: Settlement Module

#### Yêu cầu tối thiểu

- [ ] Generate settlement reports
- [ ] Daily settlement
- [ ] Payment reconciliation
- [ ] Export settlement data

#### APIs

- `GET /api/v1/settlements` - List settlements
- `POST /api/v1/settlements/generate` - Generate settlement
- `GET /api/v1/settlements/{id}` - Chi tiết settlement

#### Entities

- Settlement, SettlementItem

#### Services

- SettlementService

#### Repositories

- SettlementRepository
