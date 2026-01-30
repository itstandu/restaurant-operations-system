# Menu Management

Chi tiết tính năng quản lý menu.

## Category Management

### Tạo / cập nhật / xóa category

- **Tạo category**: Tenant Admin tạo category mới với name và display order
- **Cập nhật category**: Sửa name, display order, enable/disable
- **Xóa category**: Soft delete (chỉ khi không có menu items)

### Display Order

- Categories có display order để sắp xếp
- Có thể reorder categories
- Display order ảnh hưởng đến thứ tự hiển thị trong menu

## Menu Item Management

### Tạo menu item

- **Thông tin cơ bản**: Name, description, price
- **Category**: Link với category
- **Image**: Upload image cho menu item
- **Availability**: Mặc định available

### Cập nhật menu item

- **Price changes**: Price có thể thay đổi, nhưng không affect existing orders
- **Availability toggle**: Có thể mark unavailable (out of stock)
- **Image update**: Có thể update image

### Xóa menu item

- **Soft delete**: Menu items được soft delete
- **Preserve in orders**: Deleted items vẫn preserved trong order history
- **Cannot delete**: Không thể delete nếu có active orders

## Menu Item Variants (Future)

- **Size variants**: Small, Medium, Large
- **Add-ons**: Extra toppings, sides
- **Price modifiers**: +$2 for large, +$1 for extra cheese

## Business Rules

1. **Price snapshot**: Order items preserve menu item price tại thời điểm tạo
2. **Availability real-time**: Availability changes có hiệu lực ngay
3. **Category required**: Menu items phải belong to một category
4. **Soft delete**: Deleted items không hiển thị nhưng preserved trong orders
