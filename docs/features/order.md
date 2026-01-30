# Order Management

Chi tiết tính năng quản lý đơn hàng.

## Order Creation

### Tạo đơn từ QR code

- **Customer flow**: Customer quét QR → Chọn món → Tạo đơn tự động
- **Waiter flow**: Waiter tạo đơn trực tiếp từ admin interface
- **Table linking**: Đơn tự động link với table từ QR code

### Order Items

- **Add items**: Thêm items từ menu
- **Quantity**: Chọn quantity cho mỗi item
- **Special instructions**: Thêm special instructions (no onions, extra spicy, etc.)
- **Price snapshot**: Items preserve menu item price tại thời điểm tạo

## Order State Machine

### State Transitions

- **PENDING → CONFIRMED**: Waiter xác nhận đơn
- **CONFIRMED → PREPARING**: Automatic khi item đầu tiên preparing
- **PREPARING → READY**: Automatic khi tất cả items ready
- **READY → COMPLETED**: Waiter mark served
- **COMPLETED → PAID**: Cashier process payment
- **PENDING/CONFIRMED → CANCELLED**: Cancel đơn

### Order Modification

- **PENDING**: Có thể modify items (add, update, delete)
- **CONFIRMED**: Không thể modify, chỉ có thể cancel
- **After CONFIRMED**: Không thể modify hoặc cancel

## Order History

### Status History

- Track tất cả state transitions
- Record user và timestamp cho mỗi transition
- Notes cho mỗi transition (optional)

### Order Search

- **Filter by status**: PENDING, CONFIRMED, PREPARING, etc.
- **Filter by table**: Tìm đơn theo table
- **Filter by date**: Tìm đơn theo ngày
- **Search by order number**: Tìm đơn theo ID

## Order Reports

### Daily Reports

- Total orders
- Total revenue
- Orders by status
- Popular items

### Order Analytics

- Average order value
- Peak hours
- Table utilization
- Order completion time

## Business Rules

1. **Order total**: Calculated từ items tại thời điểm tạo
2. **Price changes**: Menu price changes không affect existing orders
3. **One order per table**: Một table chỉ có một active order tại một thời điểm (trong MVP)
4. **Order cancellation**: Chỉ có thể cancel từ PENDING hoặc CONFIRMED
5. **Order modification**: Chỉ có thể modify khi PENDING
