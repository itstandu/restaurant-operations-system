# Table & QR Management - Critical Priority

## Tổng quan

Table & QR Management quản lý tables và QR codes cho QR-based ordering.

**Timeline**: Sprint 1
**Status**: 🔴 Not Started

**Modules:**

- **Table Module** (1.1) - Table CRUD
- **QR Code Module** (1.2) - QR code generation và management

---

## Sprint 1: Table & QR Core

### Table Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: Table Module

#### Yêu cầu tối thiểu

- [ ] Tạo Table
- [ ] List Tables
- [ ] Cập nhật Table
- [ ] Xóa Table (soft delete)
- [ ] Table status (available, occupied)
- [ ] Link với current Order

#### APIs

- `POST /api/v1/tables` - Tạo table
- `GET /api/v1/tables` - List tables
- `GET /api/v1/tables/{id}` - Chi tiết table
- `PATCH /api/v1/tables/{id}` - Cập nhật table
- `DELETE /api/v1/tables/{id}` - Xóa table
- `GET /api/v1/tables/{id}/status` - Table status

#### Entities

- Table

#### Services

- TableService

#### Repositories

- TableRepository

#### Events Published

- `TableCreated`
- `TableUpdated`
- `TableOccupied`
- `TableAvailable`

#### Events Consumed

- `OrderCreated` (from Order) - Mark table occupied
- `OrderCompleted` (from Order) - Mark table available

---

### QR Code Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 1
**Module**: QR Code Module

#### Yêu cầu tối thiểu

- [ ] Generate QR code cho table
- [ ] QR code unique globally (UUID)
- [ ] Regenerate QR code
- [ ] QR code link đến tenant và table
- [ ] QR code scanning flow (conceptual)

#### APIs

- `POST /api/v1/tables/{id}/qr-code` - Generate QR code
- `GET /api/v1/tables/{id}/qr-code` - Get QR code
- `POST /api/v1/tables/{id}/qr-code/regenerate` - Regenerate QR code
- `GET /api/v1/qr/{code}` - Resolve QR code (public endpoint)

#### Entities

- QRCode

#### Services

- QRCodeService

#### Repositories

- QRCodeRepository

#### Business Rules

- Một table chỉ có một active QR code tại một thời điểm
- QR codes không expire by default (có thể set expire cho security)
- QR code link format: `/{tenantSlug}/order?table={tableId}&qr={code}`
