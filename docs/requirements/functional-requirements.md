# Functional Requirements

Yêu cầu chức năng chi tiết của hệ thống Restaurant Operations System.

## 1. Multi-Tenant Management

### 1.1 Tenant Creation

- **FR-1.1.1**: Super Admin có thể tạo tenant mới với thông tin cơ bản (name, slug)
- **FR-1.1.2**: System tự động tạo Tenant Admin user cho tenant mới
- **FR-1.1.3**: Tenant slug phải unique globally

### 1.2 Tenant Configuration

- **FR-1.2.1**: Tenant Admin có thể cấu hình timezone cho tenant
- **FR-1.2.2**: Tenant Admin có thể cấu hình currency mặc định
- **FR-1.2.3**: Tenant Admin có thể cấu hình business hours

### 1.3 Tenant Suspension

- **FR-1.3.1**: Super Admin có thể suspend tenant (blocks all access)
- **FR-1.3.2**: Suspended tenant không thể login
- **FR-1.3.3**: Super Admin có thể unsuspend tenant

## 2. User Management

### 2.1 User Creation

- **FR-2.1.1**: Tenant Admin có thể tạo user mới với email và password
- **FR-2.1.2**: Email phải unique within tenant
- **FR-2.1.3**: Password phải meet policy requirements (min 8 characters)

### 2.2 User Status Management

- **FR-2.2.1**: Tenant Admin có thể activate/suspend user
- **FR-2.2.2**: Suspended user không thể login
- **FR-2.2.3**: User status có thể là ACTIVE, SUSPENDED, LOCKED

### 2.3 Role Assignment

- **FR-2.3.1**: Tenant Admin có thể assign roles cho user
- **FR-2.3.2**: User có thể có nhiều roles (permission union)
- **FR-2.3.3**: System roles không thể delete, chỉ disable

## 3. Authentication & Authorization

### 3.1 Login

- **FR-3.1.1**: User có thể login với email và password
- **FR-3.1.2**: System returns JWT token với user và tenant context
- **FR-3.1.3**: Invalid credentials return 401 Unauthorized

### 3.2 Authorization

- **FR-3.2.1**: System checks permissions trước khi allow action
- **FR-3.2.2**: Insufficient permissions return 403 Forbidden
- **FR-3.2.3**: Permission format: `{resource}:{action}`

## 4. Menu Management

### 4.1 Category Management

- **FR-4.1.1**: Tenant Admin có thể create/update/delete categories
- **FR-4.1.2**: Categories có display order
- **FR-4.1.3**: Categories có thể enable/disable

### 4.2 Menu Item Management

- **FR-4.2.1**: Tenant Admin có thể create/update/delete menu items
- **FR-4.2.2**: Menu items belong to một category
- **FR-4.2.3**: Menu items có price, description, image
- **FR-4.2.4**: Menu items có thể mark available/unavailable

## 5. Table & QR Management

### 5.1 Table Management

- **FR-5.1.1**: Tenant Admin có thể create/update/delete tables
- **FR-5.1.2**: Tables có number và capacity
- **FR-5.1.3**: Table numbers phải unique within tenant

### 5.2 QR Code Generation

- **FR-5.2.1**: System tự động generate QR code khi tạo table
- **FR-5.2.2**: QR codes là unique globally (UUID-based)
- **FR-5.2.3**: Tenant Admin có thể regenerate QR code

## 6. Order Management

### 6.1 Order Creation

- **FR-6.1.1**: Customer hoặc Waiter có thể tạo order với items
- **FR-6.1.2**: Order phải link với table
- **FR-6.1.3**: Order items preserve menu item details (snapshot)
- **FR-6.1.4**: Order total calculated từ items tại thời điểm tạo

### 6.2 Order State Machine

- **FR-6.2.1**: Order có thể transition: PENDING → CONFIRMED → PREPARING → READY → COMPLETED → PAID
- **FR-6.2.2**: Order có thể cancel từ PENDING hoặc CONFIRMED
- **FR-6.2.3**: Invalid transitions return 409 Conflict
- **FR-6.2.4**: Only authorized users có thể perform transitions

### 6.3 Order Modification

- **FR-6.3.1**: Order items chỉ có thể modify khi order status là PENDING
- **FR-6.3.2**: Order không thể modify sau CONFIRMED (chỉ cancel)
- **FR-6.3.3**: Order cancellation soft deletes order và items

## 7. Kitchen Workflow

### 7.1 Kitchen Display

- **FR-7.1.1**: Kitchen staff có thể view orders với status CONFIRMED hoặc PREPARING
- **FR-7.1.2**: Orders sorted by creation time (FIFO)
- **FR-7.1.3**: Kitchen display shows order items với status

### 7.2 Order Item Status Updates

- **FR-7.2.1**: Kitchen staff có thể update order item status: PENDING → PREPARING → READY
- **FR-7.2.2**: Order status tự động update khi items ready
- **FR-7.2.3**: Waiter có thể mark items SERVED

## 8. Payment (Future)

### 8.1 Payment Processing

- **FR-8.1.1**: Cashier có thể process payment cho completed orders
- **FR-8.1.2**: Payment amount phải match order total
- **FR-8.1.3**: Multiple payment methods supported (future)

### 8.2 Settlement

- **FR-8.2.1**: System có thể generate settlement reports (future)
- **FR-8.2.2**: Settlement reconciliation (future)
