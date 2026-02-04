# Database Schema Design

Thiết kế database schema và data model.

## Schema Overview

Database sử dụng PostgreSQL với Prisma ORM. Tất cả tenant-scoped tables đều có `tenantId` để đảm bảo tenant isolation.

**Trường đa ngôn ngữ (i18n):** Một số model lưu tên/mô tả dạng `Json` (map locale → chuỗi, ví dụ `{ "vi": "...", "en": "..." }`). Chi tiết pattern và cách dùng: [i18n.md](./i18n.md).

## Core Tables

### Tenant

```prisma
model Tenant {
  id        String   @id @default(uuid())
  name      Json     // { "vi": "Nhà hàng A", "en": "Restaurant A" } — i18n
  slug      String   @unique
  isActive  Boolean  @default(true)
  settings  Json?    // timezone, currency, businessHours
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime?

  users      User[]
  roles      Role[]
  categories Category[]
  menuItems  MenuItem[]
  tables     Table[]
  qrcodes    QRCode[]
  orders     Order[]
}
```

### User

```prisma
model User {
  id        String   @id @default(uuid())
  email     String
  passwordHash String
  firstName String?
  lastName  String?
  tenantId  String
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  deletedAt DateTime?

  tenant    Tenant   @relation(fields: [tenantId], references: [id])
  userRoles UserRole[]
  orders    Order[]
}
```

### Role & Permission

```prisma
model Role {
  id           String   @id @default(uuid())
  tenantId     String
  name         Json     // { "vi": "Quản lý", "en": "Manager" } — i18n
  description  Json?    // { "vi": "...", "en": "..." } — i18n
  isSystemRole Boolean  @default(false)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  tenant          Tenant   @relation(fields: [tenantId], references: [id])
  userRoles       UserRole[]
  rolePermissions RolePermission[]
}
```

Role không dùng `@@unique([tenantId, name])` vì `name` là Json; kiểm tra trùng trong service.

```prisma
model Permission {
  id        String   @id @default(uuid())
  resource  String   // order, menu, table, user, role, payment, report
  action    String   // create, read, update, delete, manage
  description String?

  rolePermissions RolePermission[]
}

model UserRole {
  userId String
  roleId String

  user   User @relation(fields: [userId], references: [id])
  role   Role @relation(fields: [roleId], references: [id])

  @@unique([userId, roleId])
}

model RolePermission {
  roleId       String
  permissionId String

  role       Role       @relation(fields: [roleId], references: [id])
  permission Permission @relation(fields: [permissionId], references: [id])

  @@unique([roleId, permissionId])
}
```

### Menu

```prisma
model Category {
  id           String   @id @default(uuid())
  tenantId     String
  name         Json     // { "vi": "Đồ uống", "en": "Drinks" } — i18n
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  deletedAt    DateTime?

  tenant    Tenant    @relation(fields: [tenantId], references: [id])
  menuItems MenuItem[]
}

model MenuItem {
  id          String   @id @default(uuid())
  tenantId    String
  categoryId  String
  name        Json     // { "vi": "Cà phê đen", "en": "Black coffee" } — i18n
  description Json?    // { "vi": "...", "en": "..." } — i18n
  price       Decimal  @db.Decimal(10, 2)
  imageUrl    String?
  isAvailable Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?

  tenant     Tenant     @relation(fields: [tenantId], references: [id])
  category   Category   @relation(fields: [categoryId], references: [id])
  orderItems OrderItem[]
}
```

### Table & QR

```prisma
model Table {
  id            String   @id @default(uuid())
  tenantId      String
  number        String
  capacity      Int
  isActive      Boolean  @default(true)
  currentOrderId String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  deletedAt     DateTime?

  tenant        Tenant   @relation(fields: [tenantId], references: [id])
  qrCode        QRCode?
  orders        Order[]
}

model QRCode {
  id        String   @id @default(uuid())
  tenantId  String
  tableId  String   @unique
  code      String   @unique @default(uuid())
  expiresAt DateTime?
  createdAt DateTime @default(now())

  tenant    Tenant   @relation(fields: [tenantId], references: [id])
  table     Table    @relation(fields: [tableId], references: [id])
}
```

### Order

```prisma
model Order {
  id          String   @id @default(uuid())
  tenantId    String
  tableId     String
  userId      String?  // Waiter who created/confirmed
  status      OrderStatus @default(PENDING)
  totalAmount Decimal
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  completedAt DateTime?
  deletedAt   DateTime?

  tenant      Tenant   @relation(fields: [tenantId], references: [id])
  table       Table    @relation(fields: [tableId], references: [id])
  user        User?    @relation(fields: [userId], references: [id])
  items       OrderItem[]
  statusHistory OrderStatusHistory[]
  payments    Payment[]
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PREPARING
  READY
  COMPLETED
  PAID
  CANCELLED
}

model OrderItem {
  id             String          @id @default(uuid())
  orderId        String
  menuItemId     String
  quantity       Int
  unitPrice      Decimal         // Snapshot từ menu item
  totalPrice     Decimal
  note           String?
  menuItemName   String          // Snapshot tên món theo locale lúc tạo đơn (i18n)
  menuItemImage  String?
  status         OrderItemStatus @default(PENDING)
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt
  preparedAt     DateTime?
  readyAt        DateTime?
  servedAt       DateTime?

  order    Order    @relation(fields: [orderId], references: [id])
  menuItem MenuItem @relation(fields: [menuItemId], references: [id])
}

enum OrderItemStatus {
  PENDING
  PREPARING
  READY
  SERVED
}

model OrderStatusHistory {
  id        String   @id @default(uuid())
  orderId   String
  status    OrderStatus
  changedBy String
  notes     String?
  createdAt DateTime @default(now())

  order     Order    @relation(fields: [orderId], references: [id])
}
```

### Payment

```prisma
model Payment {
  id          String   @id @default(uuid())
  tenantId    String
  orderId     String
  amount      Decimal
  method      PaymentMethod
  status      PaymentStatus @default(PENDING)
  transactionId String?
  processedAt DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  tenant      Tenant   @relation(fields: [tenantId], references: [id])
  order       Order    @relation(fields: [orderId], references: [id])
}

enum PaymentMethod {
  CASH
  CARD
  MOBILE_PAYMENT
}

enum PaymentStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  REFUNDED
}
```

## Indexes

### Composite Indexes

```sql
-- Tenant isolation queries
CREATE INDEX idx_orders_tenant_status ON Order(tenantId, status, createdAt);
CREATE INDEX idx_menu_items_tenant_category ON MenuItem(tenantId, categoryId, deletedAt);
CREATE INDEX idx_tables_tenant_active ON Table(tenantId, isActive, deletedAt);

-- Order queries
CREATE INDEX idx_order_items_order_status ON OrderItem(orderId, status);
CREATE INDEX idx_order_status_history_order ON OrderStatusHistory(orderId, createdAt);

-- QR code lookup
CREATE INDEX idx_qr_code_code ON QRCode(code);
```

## Foreign Key Constraints

Tất cả foreign keys đều include `tenantId` để prevent cross-tenant references:

```prisma
// Example: Order references Table
Order {
  tenantId String
  tableId  String

  tenant Tenant @relation(fields: [tenantId], references: [id])
  table  Table  @relation(fields: [tableId], references: [id])

  @@index([tenantId, tableId]) // Composite index
}
```

## Soft Delete Pattern

Tất cả tenant-scoped tables có `deletedAt`:

```prisma
model Example {
  id        String   @id @default(uuid())
  tenantId  String
  deletedAt DateTime?

  // Queries automatically filter: WHERE deletedAt IS NULL
}
```

## Data Retention

- **Orders**: Retained indefinitely (legal/compliance)
- **Payments**: Retained 7 years (compliance)
- **Audit logs**: Retained 7 years
- **Deleted records**: Archived after 1 year (future)
