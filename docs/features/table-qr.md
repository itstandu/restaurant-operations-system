# Table & QR Management

Chi tiết tính năng quản lý bàn và QR code.

## Table Management

### Tạo / cập nhật / xóa table

- **Tạo table**: Tenant Admin tạo table với number và capacity
- **Cập nhật table**: Sửa number, capacity, enable/disable
- **Xóa table**: Soft delete (chỉ khi không có active orders)

### Table Status

- **AVAILABLE**: Table available, không có order
- **OCCUPIED**: Table có active order
- **Status tracking**: Track table status real-time

### Table Capacity

- **Capacity setting**: Set capacity cho mỗi table
- **Capacity validation**: Validate số lượng khách với capacity

## QR Code Generation

### Generate QR Code

- **Automatic generation**: QR code tự động generate khi tạo table
- **Unique code**: QR code sử dụng UUID, unique globally
- **QR code image**: Generate QR code image (PNG, SVG)

### QR Code Management

- **Regenerate QR code**: Tenant Admin có thể regenerate QR code
- **QR code expiration**: Optional expiration date cho security
- **QR code deactivation**: Deactivate QR code khi cần

## QR Code Scanning Flow

### Customer Flow

1. **Scan QR code**: Customer quét QR code tại bàn
2. **Resolve QR code**: System resolve QR code → Get table và tenant info
3. **Display menu**: Hiển thị menu của tenant
4. **Create order**: Customer chọn món → Tạo order tự động với tableId

### QR Code URL Format

```
/{tenantSlug}/order?table={tableId}&qr={code}
```

## Table Utilization

### Table Analytics

- **Table usage**: Track table usage over time
- **Peak hours**: Identify peak hours per table
- **Table turnover**: Average table turnover time

### Table Assignment (Future)

- **Waiter assignment**: Assign tables to waiters
- **Table sections**: Group tables into sections
- **Section management**: Manage table sections

## Business Rules

1. **Table numbers unique**: Table numbers phải unique within tenant
2. **One active QR per table**: Một table chỉ có một active QR code
3. **QR code globally unique**: QR codes unique globally (UUID)
4. **Table status**: AVAILABLE ↔ OCCUPIED cycle
5. **QR code resolution**: QR code resolution không require authentication
