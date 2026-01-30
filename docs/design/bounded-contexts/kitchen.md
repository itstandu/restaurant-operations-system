# Kitchen Workflow

**Mục đích**: Kitchen display và order item status management

**Domain**: KitchenDisplay, OrderItemStatus

## Modules

### 1.1 Kitchen Display Module

- **Responsibility**: View orders cho kitchen staff
- **Entities**: KitchenDisplay (conceptual)
- **Services**: KitchenDisplayService
- **Repositories**: OrderRepository (reuse)
- **APIs**:
  - `GET /api/v1/kitchen/orders` - List orders cho kitchen
  - `GET /api/v1/kitchen/orders/{id}` - Chi tiết order

### 1.2 Order Item Status Module

- **Responsibility**: Update order item status
- **Entities**: OrderItem (reuse từ Order context)
- **Services**: OrderItemStatusService
- **Repositories**: OrderItemRepository (reuse)
- **APIs**:
  - `PATCH /api/v1/orders/{orderId}/items/{itemId}/status` - Update item status
  - `GET /api/v1/orders/{orderId}/items` - List order items với status

## Order Item Statuses

- `PENDING`: Item được thêm vào order
- `PREPARING`: Đang chế biến
- `READY`: Sẵn sàng
- `SERVED`: Đã phục vụ

## Status Transitions

- `PENDING → PREPARING`: Kitchen staff mark
- `PREPARING → READY`: Kitchen staff mark
- `READY → SERVED`: Waiter mark

## Events Published

- `OrderItemStatusChanged` - Khi item status thay đổi

## Events Consumed

- `OrderConfirmed` (from Order) - Initialize item statuses
- `OrderCreated` (from Order) - Hiển thị order mới trong kitchen display

## Dependencies

- Order Management (cho order và order items)

## Business Rules

1. **Kitchen chỉ update item status**: Kitchen không thể modify order details
2. **Order status auto-update**: Order → PREPARING khi item đầu tiên → PREPARING
3. **Order status auto-update**: Order → READY khi tất cả items → READY
4. **FIFO ordering**: Orders sorted by creation time trong kitchen display
5. **Real-time updates**: Kitchen display updates real-time (polling trong MVP, WebSocket future)
