# Menu Management - Critical Priority

## Tổng quan

Menu Management quản lý categories và menu items cho mỗi tenant.

**Timeline**: Sprint 1
**Status**: 🔴 Not Started

**Modules:**

- **Category Module** (1.1) - Category CRUD
- **Menu Item Module** (1.2) - Menu item CRUD và availability

---

## Sprint 1: Menu Core

### Category Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: Category Module

#### Yêu cầu tối thiểu

- [ ] Tạo Category
- [ ] List Categories
- [ ] Cập nhật Category
- [ ] Xóa Category (soft delete)
- [ ] Display order
- [ ] Enable/Disable Category

#### APIs

- `POST /api/v1/categories` - Tạo category
- `GET /api/v1/categories` - List categories
- `GET /api/v1/categories/{id}` - Chi tiết category
- `PATCH /api/v1/categories/{id}` - Cập nhật category
- `DELETE /api/v1/categories/{id}` - Xóa category

#### Entities

- Category

#### Services

- CategoryService

#### Repositories

- CategoryRepository

#### Events Published

- `CategoryCreated`
- `CategoryUpdated`
- `CategoryDeleted`

---

### Menu Item Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: Menu Item Module

#### Yêu cầu tối thiểu

- [ ] Tạo Menu Item
- [ ] List Menu Items
- [ ] Cập nhật Menu Item
- [ ] Xóa Menu Item (soft delete)
- [ ] Toggle availability
- [ ] Link với Category
- [ ] Price management

#### APIs

- `POST /api/v1/menu-items` - Tạo menu item
- `GET /api/v1/menu-items` - List menu items
- `GET /api/v1/menu-items/{id}` - Chi tiết menu item
- `PATCH /api/v1/menu-items/{id}` - Cập nhật menu item
- `DELETE /api/v1/menu-items/{id}` - Xóa menu item
- `PATCH /api/v1/menu-items/{id}/availability` - Toggle availability

#### Entities

- MenuItem, MenuItemVariant (future)

#### Services

- MenuItemService

#### Repositories

- MenuItemRepository

#### Events Published

- `MenuItemCreated`
- `MenuItemUpdated`
- `MenuItemDeleted`
- `MenuItemUnavailable`

#### Business Rules

- Menu items preserve price trong orders (snapshot)
- Price changes không affect existing orders
- Availability changes có hiệu lực ngay
