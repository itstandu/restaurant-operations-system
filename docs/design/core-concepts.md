# Core Concepts

Các khái niệm cốt lõi của hệ thống Restaurant Operations System.

## Tenant

Mỗi nhà hàng là một **tenant** độc lập:

- **Data isolation**: Dữ liệu hoàn toàn tách biệt
- **User management**: Quản lý users, roles, permissions riêng
- **Configuration**: Cấu hình riêng (timezone, currency, business hours)
- **Tenant Admin**: Có một Tenant Admin quản lý tenant

**Key properties:**

- `id`: UUID duy nhất
- `name`: Tên nhà hàng
- `slug`: URL-friendly identifier
- `isActive`: Trạng thái hoạt động
- `settings`: JSONB chứa cấu hình (timezone, currency, etc.)

## Order State Machine

Đơn hàng đi qua các trạng thái theo state machine:

```
PENDING → CONFIRMED → PREPARING → READY → COMPLETED → PAID
   ↓         ↓
CANCELLED  CANCELLED
```

**State definitions:**

- **PENDING**: Đơn được tạo, items đã thêm, chờ xác nhận
- **CONFIRMED**: Đơn được xác nhận bởi waiter, gửi đến bếp
- **PREPARING**: Ít nhất một item đang được chế biến
- **READY**: Tất cả items đã sẵn, chờ phục vụ
- **COMPLETED**: Đơn đã được phục vụ, sẵn sàng thanh toán
- **PAID**: Thanh toán đã xử lý, đơn đóng
- **CANCELLED**: Đơn bị hủy (có thể từ PENDING hoặc CONFIRMED)

**Allowed transitions:**

- `PENDING → CONFIRMED`: Waiter/admin xác nhận
- `PENDING → CANCELLED`: Customer/waiter/admin hủy
- `CONFIRMED → PREPARING`: Tự động khi item đầu tiên được mark preparing
- `CONFIRMED → CANCELLED`: Waiter/admin hủy
- `PREPARING → READY`: Tự động khi tất cả items ready
- `READY → COMPLETED`: Waiter mark served
- `COMPLETED → PAID`: Cashier xử lý thanh toán

## QR-based Ordering

**Flow:**

1. **QR Code Generation**: Mỗi bàn có QR code duy nhất (UUID-based)
2. **Customer Scan**: Khách quét QR code tại bàn
3. **Menu Display**: Hiển thị menu của tenant với real-time availability
4. **Order Creation**: Khách chọn món → Tự động tạo đơn với `tableId`
5. **Order Tracking**: Đơn hiển thị real-time cho nhân viên và bếp

**Key properties:**

- QR code là unique globally (UUID)
- QR code không expire (có thể set expire cho security)
- Một bàn chỉ có một active QR code tại một thời điểm
- QR code link đến tenant và table context

## Role Hierarchy

```
Super Admin (platform-level)
  └─ Tenant Admin (tenant-level)
      ├─ Manager
      ├─ Waiter
      ├─ Kitchen Staff
      └─ Cashier
```

**Role definitions:**

- **Super Admin**: Platform-wide access, quản lý tenants
- **Tenant Admin**: Full access trong tenant, quản lý users/roles
- **Manager**: Xem reports, quản lý menu, quản lý đơn
- **Waiter**: Tạo đơn, cập nhật trạng thái, xem assigned tables
- **Kitchen Staff**: Xem đơn, cập nhật kitchen status
- **Cashier**: Xử lý thanh toán, xem đơn

## Permission Model

**Format**: `{resource}:{action}`

**Resources:**

- `order`: Order management
- `menu`: Menu items và categories
- `table`: Table management
- `user`: User management (trong tenant)
- `role`: Role management (trong tenant)
- `payment`: Payment processing
- `report`: Reports và analytics

**Actions:**

- `create`: Tạo resource mới
- `read`: Xem resource
- `update`: Sửa resource
- `delete`: Soft delete resource
- `manage`: Full CRUD + special actions

**Examples:**

- `order:create` - Có thể tạo đơn
- `order:update` - Có thể cập nhật đơn
- `menu:manage` - Full menu management
- `user:read` - Có thể xem users (nhưng không sửa)

**Permission inheritance:**

- `manage` implies tất cả actions (`create`, `read`, `update`, `delete`)
- Roles có thể có nhiều permissions
- Permissions được check ở controller/endpoint level

## Soft Delete Strategy

**Why soft delete:**

- Data retention cho legal/compliance
- Order history preservation
- Audit trail completeness
- Khả năng restore accidentally deleted data

**Implementation:**

- Tất cả tenant-scoped tables include `deletedAt TIMESTAMP NULL`
- `deletedAt IS NULL` nghĩa là active record
- `deletedAt IS NOT NULL` nghĩa là deleted record
- Deleted records excluded từ tất cả queries by default

**Cascade behavior:**

- Soft delete order → Soft delete order items
- Soft delete menu item → KHÔNG affect existing orders (items preserved)
- Soft delete user → User không thể login, nhưng orders preserved
