# Core Platform

Hệ thống cốt lõi: Tenant, User, Authentication.

## 1. Quản lý Tenant (đa nhà hàng)

### Tạo / cập nhật / khóa tenant

- **Tạo tenant**: Super Admin tạo tenant mới với thông tin cơ bản
- **Cập nhật tenant**: Super Admin sửa thông tin tenant
- **Khóa tenant**: Super Admin vô hiệu hóa tenant (soft delete)
- **Kích hoạt lại**: Super Admin unlock tenant đã bị khóa

### Cấu hình tenant-level

- **Timezone**: Cấu hình timezone cho tenant
- **Currency**: Cấu hình currency mặc định (VND, USD, ...)
- **Locale**: Cấu hình ngôn ngữ mặc định (vi, en, ...)
- **Business hours**: Giờ mở cửa, đóng cửa
- **Chính sách bảo mật**:
  - Password policy
  - Session timeout
  - MFA requirement (future)
- **Giới hạn tài nguyên theo tenant**:
  - Số lượng user tối đa
  - Số lượng table tối đa
  - Storage limit
  - API rate limit

## 2. Quản lý User

### Tạo user

- **Tạo user nội bộ**: Tenant Admin tạo user trực tiếp
- **Mời user qua email**: Gửi invitation email với activation link (future)
- **Bulk import**: Import nhiều user từ CSV/Excel (future)

### Quản lý user

- **Kích hoạt / vô hiệu hóa user**: Toggle trạng thái user
- **Reset credential**: Reset password, gửi email reset (future)
- **Quản lý trạng thái**:
  - `ACTIVE`: User hoạt động bình thường
  - `SUSPENDED`: Tạm ngưng, không thể login
  - `LOCKED`: Bị khóa do nhiều lần login sai (future)
- **Gán user vào role**: Phân quyền theo role

## 3. Authentication

### Login / Logout

- **Login**: Email/password authentication
- **Logout**: Invalidate session/token
- **Single Sign-On (SSO)**: Optional integration (future)

### Token Management

- **JWT tokens**: Stateless authentication tokens
- **Token expiration**: 15 minutes (future: refresh tokens)
- **Token revocation**: Revoke token cụ thể hoặc tất cả tokens (future)
- **Login nhiều thiết bị**: Hỗ trợ nhiều session đồng thời
- **Force logout toàn bộ session**: Logout tất cả devices (future)

### Multi-Factor Authentication (MFA)

- **TOTP**: Time-based One-Time Password (future)
- **SMS OTP**: Optional (future)
- **Recovery codes**: Backup codes khi mất device (future)

## 4. Authorization

### Role-Based Access Control (RBAC)

- **System roles**: Predefined roles (Super Admin, Tenant Admin, Manager, Waiter, Kitchen Staff, Cashier)
- **Custom roles**: Tenant Admin có thể tạo custom roles
- **Role assignment**: Users có thể có nhiều roles (permission union)

### Permission Model

- **Resource + Action**: `{resource}:{action}` format
- **Resources**: order, menu, table, user, role, payment, report
- **Actions**: create, read, update, delete, manage
- **Permission inheritance**: `manage` implies tất cả actions

### Authorization Layers

1. **API Layer**: Check quyền trước khi vào business logic
2. **Domain Layer**: Check quyền trong domain logic
3. **Data Layer**: Row-level security với tenantId filter

## 5. Tenant Context Resolution

### Request Flow

1. **Authentication**: JWT token chứa `tenantId` và `userId`
2. **Guard extraction**: `TenantGuard` extract `tenantId` từ token
3. **Request context**: Tenant ID được lưu trong `Request.tenantId`
4. **Service layer**: Services nhận `tenantId` qua dependency injection
5. **Database queries**: Prisma queries tự động include `tenantId` filter

### Super Admin Exception

- Super Admin tokens chứa `tenantId: null`
- Super Admin có thể access data của bất kỳ tenant nào với explicit tenant selection
- Super Admin endpoints yêu cầu `?tenantId=xxx` query parameter
