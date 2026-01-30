# Promotions & Discounts - Medium Priority

## Tổng quan

Promotions & Discounts cho phép tạo promotions và apply discounts cho orders.

**Timeline**: Sprint 8
**Status**: 🔴 Not Started

**Modules:**

- **Promotion Module** (1.1) - Promotion management
- **Discount Application Module** (1.2) - Apply discounts to orders

---

## Sprint 8: Promotions

### Promotion Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 8
**Module**: Promotion Module

#### Yêu cầu tối thiểu

- [ ] Tạo promotion
- [ ] Promotion types (percentage, fixed amount)
- [ ] Promotion conditions (min order amount, specific items)
- [ ] Promotion validity period
- [ ] Enable/Disable promotion

#### APIs

- `POST /api/v1/promotions` - Tạo promotion
- `GET /api/v1/promotions` - List promotions
- `PATCH /api/v1/promotions/{id}` - Cập nhật promotion
- `DELETE /api/v1/promotions/{id}` - Xóa promotion

#### Entities

- Promotion, PromotionCondition

#### Services

- PromotionService

#### Repositories

- PromotionRepository

---

### Discount Application Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 8
**Module**: Discount Application Module

#### Yêu cầu tối thiểu

- [ ] Apply promotion to order
- [ ] Calculate discount amount
- [ ] Validate promotion conditions
- [ ] Track applied promotions trong order

#### APIs

- `POST /api/v1/orders/{id}/apply-promotion` - Apply promotion
- `GET /api/v1/orders/{id}/available-promotions` - Available promotions

#### Services

- DiscountService

#### Events Published

- `PromotionApplied`

#### Events Consumed

- `OrderCreated` (from Order) - Check available promotions
