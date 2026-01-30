# Multi-Location Support - Low Priority

## Tổng quan

Multi-Location Support cho phép một tenant có nhiều locations (chi nhánh).

**Timeline**: Future
**Status**: 🔴 Not Started

**Modules:**

- **Location Module** (1.1) - Location management
- **Location Scoping Module** (1.2) - Scope tables/orders to locations

---

## Future: Multi-Location

### Location Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: Future
**Module**: Location Module

#### Yêu cầu tối thiểu

- [ ] Tạo location
- [ ] List locations
- [ ] Cập nhật location
- [ ] Location settings (address, phone, etc.)
- [ ] Location-specific menu (optional)

#### APIs

- `POST /api/v1/locations` - Tạo location
- `GET /api/v1/locations` - List locations
- `PATCH /api/v1/locations/{id}` - Cập nhật location

#### Entities

- Location

#### Services

- LocationService

#### Repositories

- LocationRepository

---

### Location Scoping Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: Future
**Module**: Location Scoping Module

#### Yêu cầu tối thiểu

- [ ] Scope tables to locations
- [ ] Scope orders to locations
- [ ] Location-based reporting
- [ ] Cross-location data access (admin only)

#### Entities

- Table (add locationId)
- Order (add locationId)

#### Business Rules

- Tables belong to one location
- Orders belong to one location
- Location Admin chỉ có thể access data của location mình
- Tenant Admin có thể access tất cả locations
