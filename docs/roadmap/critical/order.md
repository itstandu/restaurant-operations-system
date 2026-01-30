# Order Management - Critical Priority

## Tổng quan

Order Management là core domain của hệ thống, bao gồm order creation, state machine, và order lifecycle management.

**Timeline**: Sprint 1-2
**Status**: 🔴 Not Started

**Modules:**

- **Order Core Module** (1.1) - CRUD Order, order items
- **Order State Machine Module** (1.2) - State transitions và validation
- **Order History Module** (1.3) - Order status history và audit

---

## Sprint 1: Order Core Module

### Order Core Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: Order Core Module

#### Yêu cầu tối thiểu

- [ ] Tạo Order với items
- [ ] Thêm/sửa/xóa items trong order (chỉ khi PENDING)
- [ ] Xem chi tiết Order
- [ ] Danh sách Order (filter, search, pagination)
- [ ] Link Order với Table
- [ ] Order total calculation
- [ ] API endpoints

#### APIs

- `POST /api/v1/orders` - Tạo order
- `GET /api/v1/orders` - List orders
- `GET /api/v1/orders/{id}` - Chi tiết order
- `POST /api/v1/orders/{orderId}/items` - Thêm item
- `PATCH /api/v1/orders/{orderId}/items/{itemId}` - Cập nhật item
- `DELETE /api/v1/orders/{orderId}/items/{itemId}` - Xóa item

#### Entities

- Order, OrderItem

#### Services

- OrderService, OrderItemService

#### Repositories

- OrderRepository, OrderItemRepository

#### Events Published

- `OrderCreated`
- `OrderItemAdded`
- `OrderItemUpdated`
- `OrderItemRemoved`

#### Events Consumed

- `MenuItemUnavailable` (from Menu) - Prevent adding unavailable items

---

## Sprint 2: Order State Machine

### Order State Machine Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 2
**Module**: Order State Machine Module

#### Yêu cầu tối thiểu

- [ ] State machine implementation
- [ ] State transitions validation
- [ ] Permission checks cho transitions
- [ ] Order confirmation
- [ ] Order cancellation
- [ ] Order completion
- [ ] Auto-transitions (PREPARING → READY)

#### APIs

- `PATCH /api/v1/orders/{id}/confirm` - Confirm order
- `PATCH /api/v1/orders/{id}/cancel` - Cancel order
- `PATCH /api/v1/orders/{id}/complete` - Complete order
- `GET /api/v1/orders/{id}/available-transitions` - Available transitions

#### States

- PENDING → CONFIRMED → PREPARING → READY → COMPLETED → PAID
- PENDING/CONFIRMED → CANCELLED

#### State Transitions

- **PENDING → CONFIRMED**: Waiter/admin với `order:update` permission
- **PENDING → CANCELLED**: Customer/waiter/admin
- **CONFIRMED → PREPARING**: Automatic khi item đầu tiên preparing
- **CONFIRMED → CANCELLED**: Waiter/admin với `order:cancel` permission
- **PREPARING → READY**: Automatic khi tất cả items ready
- **READY → COMPLETED**: Waiter với `order:update` permission

#### Services

- OrderStateMachineService, OrderTransitionService

#### Events Published

- `OrderConfirmed`
- `OrderCancelled`
- `OrderStatusChanged`
- `OrderCompleted`

---

## Sprint 2: Order History Module

### Order History Module (1.3)

**Status**: ⚪ Not Started
**Sprint**: 2
**Module**: Order History Module

#### Yêu cầu tối thiểu

- [ ] Track order status changes
- [ ] Track order item status changes
- [ ] Audit trail với user và timestamp
- [ ] Order history API

#### APIs

- `GET /api/v1/orders/{id}/history` - Order status history

#### Entities

- OrderStatusHistory

#### Services

- OrderHistoryService

#### Repositories

- OrderStatusHistoryRepository

#### Events Consumed

- `OrderStatusChanged` (from Order State Machine)
- `OrderItemStatusChanged` (from Kitchen Workflow)
