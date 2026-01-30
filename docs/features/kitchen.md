# Kitchen Workflow

Chi tiết tính năng kitchen display và workflow.

## Kitchen Display

### View Orders

- **Filter by status**: CONFIRMED, PREPARING orders
- **Sort by time**: FIFO (first in, first out)
- **Order details**: Table number, items, special instructions
- **Real-time updates**: Polling trong MVP, WebSocket future

### Order Information

- **Table number**: Hiển thị số bàn
- **Order items**: Danh sách items với quantity
- **Special instructions**: Hiển thị special instructions
- **Order time**: Thời gian đơn được tạo/xác nhận

## Order Item Status Management

### Update Item Status

- **PENDING → PREPARING**: Kitchen staff mark item đang chế biến
- **PREPARING → READY**: Kitchen staff mark item sẵn sàng
- **READY → SERVED**: Waiter mark item đã phục vụ

### Order Status Auto-update

- **Order → PREPARING**: Automatic khi item đầu tiên → PREPARING
- **Order → READY**: Automatic khi tất cả items → READY
- **Order → COMPLETED**: Automatic khi tất cả items → SERVED (future)

## Kitchen Notifications

### New Order Alert

- **Visual alert**: Highlight đơn mới
- **Sound alert**: Optional sound notification (future)
- **Auto-refresh**: Kitchen display tự động refresh

### Order Ready Notification

- **Waiter notification**: Notify waiter khi order ready
- **Table notification**: Notify customer (future)

## Kitchen Analytics (Future)

### Prep Time Tracking

- **Average prep time**: Track average prep time per item
- **Prep time estimation**: Estimate prep time cho orders mới
- **Performance metrics**: Kitchen staff performance

### Kitchen Display Customization

- **Layout options**: Customize kitchen display layout
- **Filter options**: Filter by category, priority
- **Display settings**: Font size, colors, etc.

## Business Rules

1. **Kitchen read-only**: Kitchen chỉ có thể update item status, không thể modify order
2. **FIFO ordering**: Orders sorted by creation time
3. **Status transitions**: Item status transitions validated
4. **Order completion**: Order completed khi tất cả items served
