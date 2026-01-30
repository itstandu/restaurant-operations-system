# Table & QR Management

**Mục đích**: Quản lý tables và QR codes cho QR-based ordering

**Domain**: Table, QRCode

## Modules

### 1.1 Table Module

- **Responsibility**: Quản lý tables
- **Entities**: Table
- **Services**: TableService
- **Repositories**: TableRepository
- **APIs**:
  - `POST /api/v1/tables` - Tạo table
  - `GET /api/v1/tables` - List tables
  - `GET /api/v1/tables/{id}` - Chi tiết table
  - `PATCH /api/v1/tables/{id}` - Cập nhật table
  - `DELETE /api/v1/tables/{id}` - Xóa table
  - `GET /api/v1/tables/{id}/status` - Table status

### 1.2 QR Code Module

- **Responsibility**: QR code generation và management
- **Entities**: QRCode
- **Services**: QRCodeService
- **Repositories**: QRCodeRepository
- **APIs**:
  - `POST /api/v1/tables/{id}/qr-code` - Generate QR code
  - `GET /api/v1/tables/{id}/qr-code` - Get QR code
  - `POST /api/v1/tables/{id}/qr-code/regenerate` - Regenerate QR code
  - `GET /api/v1/qr/{code}` - Resolve QR code (public endpoint)

## Events Published

- `TableCreated`
- `TableUpdated`
- `TableOccupied` - Khi order được tạo
- `TableAvailable` - Khi order completed
- `QRCodeGenerated`
- `QRCodeRegenerated`

## Events Consumed

- `OrderCreated` (from Order) - Mark table occupied
- `OrderCompleted` (from Order) - Mark table available

## Dependencies

- IAM (cho authorization)

## Business Rules

1. **Table numbers unique within tenant**: Table numbers phải unique trong tenant
2. **One active QR code per table**: Một table chỉ có một active QR code tại một thời điểm
3. **QR codes globally unique**: QR codes sử dụng UUID, unique globally
4. **QR codes don't expire by default**: Có thể set expiration cho security
5. **Table status**: Available → Occupied → Available cycle
