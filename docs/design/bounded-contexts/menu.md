# Menu Management

**Mục đích**: Quản lý menu items và categories

**Domain**: Category, MenuItem, MenuItemVariant

## Modules

### 1.1 Category Module

- **Responsibility**: Quản lý categories
- **Entities**: Category
- **Services**: CategoryService
- **Repositories**: CategoryRepository
- **APIs**:
  - `POST /api/v1/categories` - Tạo category
  - `GET /api/v1/categories` - List categories
  - `GET /api/v1/categories/{id}` - Chi tiết category
  - `PATCH /api/v1/categories/{id}` - Cập nhật category
  - `DELETE /api/v1/categories/{id}` - Xóa category (soft delete)

### 1.2 Menu Item Module

- **Responsibility**: Quản lý menu items
- **Entities**: MenuItem, MenuItemVariant
- **Services**: MenuItemService
- **Repositories**: MenuItemRepository
- **APIs**:
  - `POST /api/v1/menu-items` - Tạo menu item
  - `GET /api/v1/menu-items` - List menu items
  - `GET /api/v1/menu-items/{id}` - Chi tiết menu item
  - `PATCH /api/v1/menu-items/{id}` - Cập nhật menu item
  - `DELETE /api/v1/menu-items/{id}` - Xóa menu item (soft delete)
  - `PATCH /api/v1/menu-items/{id}/availability` - Toggle availability

## Events Published

- `MenuItemCreated`
- `MenuItemUpdated`
- `MenuItemDeleted`
- `MenuItemUnavailable` - Khi item marked unavailable

## Events Consumed

- None

## Dependencies

- IAM (cho authorization)

## Business Rules

1. **Menu items belong to one category**: Một item chỉ thuộc một category
2. **Price changes don't affect orders**: Order items preserve price tại thời điểm tạo
3. **Soft delete**: Deleted items không hiển thị nhưng preserved trong order history
4. **Availability is real-time**: Availability changes có hiệu lực ngay
