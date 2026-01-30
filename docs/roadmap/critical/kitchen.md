# Kitchen Workflow - Critical Priority

## Tổng quan

Kitchen Workflow cung cấp kitchen display và order item status management.

**Timeline**: Sprint 2
**Status**: 🔴 Not Started

**Modules:**

- **Kitchen Display Module** (1.1) - View orders cho kitchen
- **Order Item Status Module** (1.2) - Update order item status

---

## Sprint 2: Kitchen Core

### Kitchen Display Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 2
**Module**: Kitchen Display Module

#### Yêu cầu tối thiểu

- [ ] View orders với status CONFIRMED hoặc PREPARING
- [ ] Orders sorted by creation time (FIFO)
- [ ] Display order items với status
- [ ] Filter orders by status
- [ ] Real-time updates (polling-based trong MVP)

#### APIs

- `GET /api/v1/kitchen/orders` - List orders cho kitchen
- `GET /api/v1/kitchen/orders/{id}` - Chi tiết order

#### Services

- KitchenDisplayService

#### Repositories

- OrderRepository (reuse)

#### Events Consumed

- `OrderConfirmed` (from Order) - Hiển thị order mới
- `OrderItemStatusChanged` (from Order Item Status) - Update display

---

### Order Item Status Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 2
**Module**: Order Item Status Module

#### Yêu cầu tối thiểu

- [ ] Update order item status: PENDING → PREPARING → READY
- [ ] Order status auto-update khi items ready
- [ ] Waiter mark items SERVED
- [ ] Track item status history

#### APIs

- `PATCH /api/v1/orders/{orderId}/items/{itemId}/status` - Update item status
- `GET /api/v1/orders/{orderId}/items` - List order items với status

#### Item Statuses

- `PENDING`: Item được thêm vào order
- `PREPARING`: Đang chế biến
- `READY`: Sẵn sàng
- `SERVED`: Đã phục vụ

#### Status Transitions

- `PENDING → PREPARING`: Kitchen staff mark
- `PREPARING → READY`: Kitchen staff mark
- `READY → SERVED`: Waiter mark

#### Services

- OrderItemStatusService

#### Repositories

- OrderItemRepository (reuse)

#### Events Published

- `OrderItemStatusChanged`

#### Events Consumed

- `OrderConfirmed` (from Order) - Initialize item statuses

#### Business Rules

- Order → `PREPARING` khi item đầu tiên → `PREPARING`
- Order → `READY` khi tất cả items → `READY`
- Kitchen chỉ có thể update item status, không thể modify order details
