# Customer Loyalty Program - Low Priority

## Tổng quan

Customer Loyalty Program cho phép tích điểm và rewards cho customers.

**Timeline**: Future
**Status**: 🔴 Not Started

**Modules:**

- **Customer Account Module** (1.1) - Customer account management
- **Loyalty Points Module** (1.2) - Points accumulation và redemption

---

## Future: Customer Loyalty

### Customer Account Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: Future
**Module**: Customer Account Module

#### Yêu cầu tối thiểu

- [ ] Customer registration
- [ ] Customer profile
- [ ] Order history cho customer
- [ ] Customer preferences

#### APIs

- `POST /api/v1/customers` - Register customer
- `GET /api/v1/customers/{id}` - Customer profile
- `GET /api/v1/customers/{id}/orders` - Customer order history

#### Entities

- Customer

#### Services

- CustomerService

#### Repositories

- CustomerRepository

---

### Loyalty Points Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: Future
**Module**: Loyalty Points Module

#### Yêu cầu tối thiểu

- [ ] Points accumulation (based on order amount)
- [ ] Points redemption (discounts)
- [ ] Points history
- [ ] Loyalty tiers

#### APIs

- `GET /api/v1/customers/{id}/points` - Customer points
- `POST /api/v1/customers/{id}/points/redeem` - Redeem points
- `GET /api/v1/customers/{id}/points/history` - Points history

#### Entities

- LoyaltyPoints, PointsTransaction

#### Services

- LoyaltyPointsService

#### Events Consumed

- `OrderPaid` (from Payment) - Accumulate points
