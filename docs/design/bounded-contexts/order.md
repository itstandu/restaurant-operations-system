# Order Management

**Mục đích**: Quản lý lifecycle của đơn hàng từ tạo đến thanh toán

**Domain**: Order, OrderItem, OrderStatusHistory, OrderStateMachine

## Modules

### 1.1 Order Module

- **Responsibility**: Quản lý đơn hàng và state transitions
- **Entities**: Order, OrderItem, OrderStatusHistory
- **Services**: OrderService, OrderStateService
- **Repositories**: OrderRepository, OrderItemRepository
- **APIs**:
  - `POST /api/v1/orders` - Tạo đơn mới
  - `GET /api/v1/orders` - List đơn (với filters)
  - `GET /api/v1/orders/{id}` - Chi tiết đơn
  - `PATCH /api/v1/orders/{id}/confirm` - Xác nhận đơn
  - `PATCH /api/v1/orders/{id}/cancel` - Hủy đơn
  - `PATCH /api/v1/orders/{id}/complete` - Hoàn thành đơn

### 1.2 Order Item Module

- **Responsibility**: Quản lý items trong đơn
- **Entities**: OrderItem, OrderItemStatus
- **Services**: OrderItemService
- **Repositories**: OrderItemRepository
- **APIs**:
  - `POST /api/v1/orders/{orderId}/items` - Thêm item vào đơn
  - `PATCH /api/v1/orders/{orderId}/items/{itemId}` - Cập nhật item
  - `DELETE /api/v1/orders/{orderId}/items/{itemId}` - Xóa item (chỉ khi PENDING)
  - `PATCH /api/v1/orders/{orderId}/items/{itemId}/status` - Cập nhật status item

### 1.3 Order State Machine Module

- **Responsibility**: Quản lý state transitions và validation
- **Entities**: OrderState, OrderTransition
- **Services**: OrderStateMachineService
- **Repositories**: OrderStatusHistoryRepository
- **APIs**:
  - `GET /api/v1/orders/{id}/history` - Lịch sử state changes
  - `GET /api/v1/orders/{id}/available-transitions` - Available transitions

## Order State Machine

### States

- `PENDING`: Đơn được tạo, chờ xác nhận
- `CONFIRMED`: Đơn được xác nhận, gửi đến bếp
- `PREPARING`: Đang chế biến
- `READY`: Sẵn sàng phục vụ
- `COMPLETED`: Đã phục vụ, chờ thanh toán
- `PAID`: Đã thanh toán
- `CANCELLED`: Đã hủy

### Allowed Transitions

**From PENDING:**

- → `CONFIRMED` (by waiter/admin với `order:update` permission)
- → `CANCELLED` (by customer/waiter/admin)

**From CONFIRMED:**

- → `PREPARING` (automatic khi item đầu tiên marked preparing)
- → `CANCELLED` (by waiter/admin với `order:cancel` permission)

**From PREPARING:**

- → `READY` (automatic khi tất cả items ready)

**From READY:**

- → `COMPLETED` (by waiter với `order:update` permission)

**From COMPLETED:**

- → `PAID` (by cashier với `payment:process` permission)

**Terminal states:**

- `CANCELLED` - Không có transitions
- `PAID` - Không có transitions

### Who Can Perform Transitions

- **PENDING → CONFIRMED**: Waiter, Tenant Admin, Manager
- **PENDING → CANCELLED**: Customer (own order), Waiter, Tenant Admin, Manager
- **CONFIRMED → CANCELLED**: Waiter, Tenant Admin, Manager
- **READY → COMPLETED**: Waiter, Tenant Admin, Manager
- **COMPLETED → PAID**: Cashier, Tenant Admin

## Order Item Status

Order items có status riêng:

- `PENDING`: Item được thêm vào đơn
- `PREPARING`: Đang chế biến
- `READY`: Sẵn sàng
- `SERVED`: Đã phục vụ

**Item status transitions:**

- `PENDING → PREPARING`: Kitchen staff mark
- `PREPARING → READY`: Kitchen staff mark
- `READY → SERVED`: Waiter mark

**Order status tự động update:**

- Order → `PREPARING` khi item đầu tiên → `PREPARING`
- Order → `READY` khi tất cả items → `READY`

## Events Published

- `OrderCreated` - Đơn được tạo
- `OrderConfirmed` - Đơn được xác nhận
- `OrderCancelled` - Đơn bị hủy
- `OrderItemStatusChanged` - Status item thay đổi
- `OrderStatusChanged` - Status đơn thay đổi
- `OrderCompleted` - Đơn hoàn thành
- `OrderPaid` - Đơn đã thanh toán

## Events Consumed

- `MenuItemUnavailable` - Từ Menu context, mark items unavailable trong đơn đang PENDING
- `TableOccupied` - Từ Table context, mark table occupied khi đơn được tạo
- `TableAvailable` - Từ Table context, mark table available khi đơn completed

## Dependencies

- **Menu Context**: Lấy menu item details khi tạo order item
- **Table Context**: Link đơn với table
- **User Context**: Link đơn với waiter/user
- **Payment Context**: Xử lý thanh toán khi đơn completed

## Business Rules

1. **Order cannot be modified after CONFIRMED**: Chỉ có thể cancel, không thể sửa items
2. **Order total calculated at creation**: Price changes không affect existing orders
3. **Order belongs to one table**: Một đơn chỉ thuộc một bàn
4. **Order items preserve menu item snapshot**: Order items lưu menu item details tại thời điểm tạo
5. **Order cancellation**: Chỉ có thể cancel từ PENDING hoặc CONFIRMED, không thể cancel sau khi PREPARING
