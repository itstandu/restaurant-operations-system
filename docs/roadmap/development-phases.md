# Development Phases & Timeline

Lộ trình phát triển hệ thống Restaurant Operations System từ đầu đến hoàn thiện.

## Tổng quan Timeline

| Phase                           | Sprint | Duration               | Focus                                           | Status              |
| ------------------------------- | ------ | ---------------------- | ----------------------------------------------- | ------------------- |
| **Phase 1: Foundation**         | 1-2    | 4 tuần                 | Infrastructure, IAM APIs + Admin Auth UI        | 🟢 Completed (100%) |
| **Phase 2: Core Features**      | 3-4    | 4 tuần                 | Menu, Table & QR APIs + Admin Management UI     | 🟢 Completed (100%) |
| **Phase 3: Kitchen & Workflow** | 5-6    | 4 tuần                 | Order, Kitchen APIs + Admin Order/Kitchen UI    | 🟢 Completed (100%) |
| **Phase 4: MVP Completion**     | 7-8    | 4 tuần                 | Payment APIs + Admin Payment UI + Testing       | 🟢 Completed (95%)  |
| **Phase 5: Production Ready**   | 9-10   | 4 tuần                 | Real-time APIs + Admin Real-time Integration    | 🟢 Completed (100%) |
| **Phase 6: Advanced Features**  | 11-12  | 4 tuần                 | Custom Roles, Reporting APIs + Admin Dashboards | 🟢 Completed (100%) |
| **Phase 7: Scale & Optimize**   | 13-14  | 4 tuần                 | Infrastructure + Admin Performance & Polish     | 🔴 Not Started      |
| **Total MVP**                   | 1-8    | **16 tuần** (~4 tháng) | MVP Complete (API + Admin UI)                   | 🟢 Completed (~95%) |
| **Total Full**                  | 1-14   | **28 tuần** (~7 tháng) | Full Feature Set                                | 🔴 Not Started      |

## Tech Stack - Admin UI

| Layer          | Technology                                      |
| -------------- | ----------------------------------------------- |
| Framework      | Next.js 14+ (App Router)                        |
| UI Library     | shadcn/ui + Tailwind CSS                        |
| State          | TanStack Query (server state), Zustand (client) |
| Forms          | React Hook Form + Zod                           |
| Tables         | TanStack Table                                  |
| Charts         | Recharts                                        |
| Real-time      | Socket.io Client                                |
| Authentication | JWT + HTTP-only cookies                         |

---

## Phase 1: Foundation (Sprint 1-2)

**Duration**: 4 tuần
**Goal**: Setup infrastructure, core platform và Admin authentication UI
**Status**: 🟢 Completed (100%)

### Sprint 1: Infrastructure & IAM APIs

**Week 1-2**

#### Infrastructure Setup ✅

- [x] Project setup (NestJS, Next.js, Turborepo) ✅
- [x] Database setup (PostgreSQL, Prisma) ✅
- [x] Docker Compose configuration ✅
- [x] Environment configuration ✅
- [x] CI/CD pipeline setup (GitHub Actions) ✅

#### API: IAM - Tenant Module ✅

- [x] Tenant entity và repository ✅
- [x] Tenant CRUD APIs ✅
- [x] Tenant context resolution ✅
- [x] Multi-tenant isolation middleware (TenantGuard) ✅

#### API: IAM - User Module ✅

- [x] User entity và repository ✅
- [x] User CRUD APIs ✅
- [x] User status management ✅
- [x] User pagination và search ✅

#### Admin UI: Foundation Setup ✅

- [x] Admin app structure (Next.js App Router) ✅
- [x] UI component library setup (shadcn/ui) ✅
- [x] Tailwind CSS configuration ✅
- [x] Base layout components (Sidebar, Header, Main) ✅
- [x] Theme setup (light/dark mode) ✅
- [x] API client setup (axios wrapper) ✅
- [x] TanStack Query provider setup ✅

**Deliverables:**

- [x] Multi-tenant database setup ✅
- [x] Tenant và User management APIs ✅
- [x] Basic authentication structure ✅
- [x] Admin UI foundation ready ✅

### Sprint 2: Authentication & Authorization

**Week 3-4**

#### API: IAM - Authentication Module ✅

- [x] JWT token generation ✅
- [x] Login/Logout APIs ✅
- [x] Token validation guard ✅
- [x] Password hashing (bcrypt) ✅
- [x] HTTP-only cookie token storage ✅

#### API: IAM - Role & Permission Module ✅

- [x] Role và Permission entities ✅
- [x] System roles setup ✅
- [x] Permission checking guard ✅
- [x] RBAC implementation ✅

#### Admin UI: Authentication Pages ✅

- [x] Login page với form validation ✅
- [x] Logout functionality ✅
- [x] Auth context/provider ✅
- [x] Protected route wrapper (AuthGuard) ✅
- [x] Token storage (HTTP-only cookies) ✅
- [x] Auto-redirect logic (login ↔ dashboard) ✅

#### Admin UI: User Management Pages ✅

- [x] User list page với Card grid ✅
- [x] User create/edit form modal ✅
- [x] User status toggle (active/inactive) ✅
- [x] User search (server-side) ✅
- [x] Pagination component ✅

#### Admin UI: Role Management Pages ✅

- [x] Role list page với Card grid ✅
- [x] Role create/edit form modal với Permission matrix ✅
- [x] System role protection ✅

#### Admin UI: Tenant Settings Page ✅

- [x] Tenant profile view/edit ✅
- [x] Tenant settings form (timezone, currency, business hours) ✅

#### Security & Code Quality Improvements ✅

- [x] Password validation enhanced (min 8 characters) ✅
- [x] Cross-tenant role assignment prevention ✅
- [x] AccessDenied component for authorization errors ✅
- [x] Auth provider refactoring for better separation of concerns ✅
- [x] API client 401 handling improvements (no redirect on login endpoint) ✅
- [x] CSS cleanup (removed duplicate dark theme variables) ✅
- [x] Toast hook dependency fix ✅

#### Translate (i18n) ✅

- [x] API: messageKey cho lỗi (AUTH, TENANT, USER, ROLE) ✅
- [x] Admin: next-intl setup, routing [locale] ✅
- [x] Admin: locale files (vi.json, en.json) cho Login, Nav, Users, Roles, Settings ✅
- [x] Admin: form labels và validation messages dịch ✅
- [x] Admin: Tenant/Role name + description dạng Json (vi/en), helper getTenantDisplayName / getRoleDisplayName ✅

**Deliverables:**

- [x] Complete authentication flow (API + UI) ✅
- [x] RBAC với system roles ✅
- [x] Permission-based authorization ✅
- [x] Admin login/logout working ✅
- [x] User management UI complete ✅
- [x] Security hardening completed ✅
- [x] Code quality improvements ✅

---

## Phase 2: Core Features (Sprint 3-4)

**Duration**: 4 tuần
**Goal**: Menu management, Table & QR APIs và Admin UI tương ứng

### Sprint 3: Menu Management

**Week 5-6**

#### API: Category Module ✅

- [x] Category entity và repository ✅
- [x] Category CRUD APIs ✅
- [x] Display order management ✅

#### API: Menu Item Module ✅

- [x] MenuItem entity và repository ✅
- [x] MenuItem CRUD APIs ✅
- [x] Availability toggle ✅
- [x] Image URL support (basic) ✅

#### Admin UI: Menu Management Pages ✅

- [x] Category list page với drag-drop reorder ✅
- [x] Category create/edit modal ✅
- [x] Menu item list page với DataTable ✅
- [x] Menu item create/edit form ✅
- [x] Image URL input (basic) ✅
- [x] Availability toggle switch ✅
- [x] Menu item search và filter ✅
- [x] Menu preview component ✅
- [x] Bulk actions (enable/disable multiple items) ✅

#### Translate (i18n) ✅

- [x] Schema: Category.name, MenuItem.name/description, Tenant.name, Role.name/description → Json (vi/en) ✅
- [x] API: DTOs và services hỗ trợ name/description Record<string, string> ✅
- [x] API: OrderItem snapshot menuItemName theo locale (CreateOrderDto.locale, AddOrderItemDto.locale) ✅
- [x] Admin: Category/MenuItem/Tenant/Role form nameVi, nameEn (và descriptionVi/En khi có) ✅
- [x] Admin: getCategoryDisplayName, getMenuItemDisplayName, getTenantDisplayName, getRoleDisplayName(..., locale) ✅
- [x] Admin: Menu, Categories, Menu items, Settings tenant, Roles, Orders/new dùng locale ✅

**Deliverables:**

- ✅ Complete menu management APIs
- ✅ Category và MenuItem APIs
- ✅ Admin Menu Management UI complete
- ✅ Menu display cho customers

### Sprint 4: Table & QR Management

**Week 7-8**

#### API: Table Module ✅

- [x] Table entity và repository ✅
- [x] Table CRUD APIs ✅
- [x] Table status management ✅

#### API: QR Code Module ✅

- [x] QRCode entity và repository ✅
- [x] QR code generation ✅
- [x] QR code resolution API (public) ✅
- [x] QR code image generation (via external service) ✅

#### Admin UI: Table Management Pages ✅

- [x] Table list page với grid view ✅
- [x] Table create/edit modal ✅
- [x] Table status badge component ✅
- [x] Bulk table creation ✅

#### Admin UI: QR Code Management Pages ✅

- [x] QR code generate button ✅
- [x] QR code preview với image ✅
- [x] QR code download (PNG) ✅
- [x] QR code print support ✅
- [x] QR code regenerate with confirmation ✅

#### Translate (i18n) ✅

- [x] Admin: Table management UI strings trong locale (Phase 2 scope) ✅
- [x] Admin: Sidebar, Settings, status labels đã dùng useTranslations ✅

**Deliverables:**

- ✅ Table management APIs complete
- ✅ QR code generation và scanning APIs
- ✅ Admin Table Management UI complete
- ✅ Admin QR Code Management UI complete
- ✅ Public QR resolution endpoint

---

## Phase 3: Kitchen & Workflow (Sprint 5-6)

**Duration**: 4 tuần
**Goal**: Order management, kitchen workflow APIs và Admin UI tương ứng
**Status**: 🟢 Completed (100%)

### Sprint 5: Order Management

**Week 9-10**

#### API: Order Core Module ✅

- [x] Order entity và repository ✅
- [x] OrderItem entity và repository ✅
- [x] Order creation API ✅
- [x] Order items management ✅
- [x] Order total calculation ✅

#### API: Order State Machine Module ✅

- [x] Order state machine implementation ✅
- [x] State transition validation ✅
- [x] Order confirmation API ✅
- [x] Order cancellation API ✅

#### Admin UI: Order Management Pages ✅

- [x] Order list page với advanced DataTable ✅
- [x] Order status filter tabs (All, Pending, Confirmed, etc.) ✅
- [x] Order detail page/modal ✅
- [x] Order items list with status ✅
- [x] Order timeline/history component ✅
- [x] Order actions (confirm, cancel, complete, mark paid) ✅
- [x] Order search (by ID, table, customer) ✅
- [x] Order statistics cards ✅
- [x] Auto-refresh mechanism (30 seconds) ✅
- [x] Order date range filter ✅
- [x] Order export (CSV) ✅

#### Translate (i18n) ✅

- [x] API: messageKey cho ORDER\_\* errors ✅
- [x] Admin: Order status labels (pending, confirmed, preparing, …) dùng i18n ✅
- [x] Admin: Orders list, Order detail, New order (locale cho snapshot tên món) ✅
- [x] Admin: useErrorTranslation cho API messageKey ✅

**Deliverables:**

- ✅ Order creation và management APIs
- ✅ Order state machine working
- ✅ Order confirmation flow
- ✅ Admin Order Management UI complete

### Sprint 6: Kitchen Workflow

**Week 11-12**

#### API: Kitchen Display Module ✅

- [x] Kitchen orders API ✅
- [x] Order filtering và sorting ✅
- [x] Kitchen statistics API ✅

#### API: Order Item Status Module ✅

- [x] Order item status updates ✅
- [x] Order status auto-update logic ✅
- [x] Kitchen status update APIs ✅

#### Admin UI: Kitchen Display System (KDS) ✅

- [x] Kitchen display page (full-screen optimized) ✅
- [x] Order card component với items list ✅
- [x] 3-column Kanban layout (Confirmed → Preparing → Ready) ✅
- [x] Order item status buttons (PENDING → PREPARING → READY → SERVED) ✅
- [x] Order completion button ✅
- [x] Auto-refresh/polling mechanism (10 seconds) ✅
- [x] Order priority highlighting (urgency colors) ✅
- [x] Time elapsed indicator per order ✅
- [x] Kitchen statistics display ✅
- [x] Audio notification on new orders ✅
- [ ] Kitchen view filters (by station - future)

#### Admin UI: Order Monitoring Dashboard ✅

- [x] Active orders overview widget ✅
- [x] Average wait time calculation ✅
- [x] Kitchen load indicator ✅
- [x] Order status distribution (progress bars) ✅
- [x] Urgency breakdown ✅
- [x] Item statistics ✅

#### Translate (i18n) ✅

- [x] Admin: Kitchen page status labels và UI strings trong locale ✅
- [x] Admin: Order item status (PENDING, PREPARING, READY, SERVED) dịch ✅

**Deliverables:**

- ✅ Kitchen display APIs working
- ✅ Order item status management APIs
- ✅ Order status auto-updates
- ✅ Admin Kitchen Display UI complete
- ✅ Kitchen monitoring dashboard complete

---

## Phase 4: MVP Completion (Sprint 7-8)

**Duration**: 4 tuần
**Goal**: Payment (manual), Testing, Deployment và Admin Payment UI

### Sprint 7: Payment & Order Completion

**Week 13-14**

#### API: Payment Module (Manual)

- [x] Payment entity và repository ✅
- [x] Manual payment processing API ✅
- [x] Payment methods support (cash, card, transfer) ✅
- [x] Payment history ✅
- [x] Order completion flow ✅

#### API: Order History

- [x] Order status history tracking ✅
- [x] Order history API ✅
- [x] Order search và filtering ✅

#### Admin UI: Payment Management Pages

- [x] Payment processing modal/page ✅
- [x] Payment method selection ✅
- [x] Amount input với calculator ✅
- [x] Change calculation (for cash) ✅
- [x] Split bill functionality (basic) ✅
- [x] Payment receipt preview ✅
- [x] Payment confirmation dialog ✅
- [x] Payment history list ✅
- [x] Daily payment summary widget ✅

#### Admin UI: Order History Pages

- [x] Order history page với advanced filters ✅
- [x] Order detail view (read-only) ✅
- [x] Order receipt print/download ✅
- [x] Order history export ✅

#### Translate (i18n)

- [x] API: messageKey cho PAYMENT\_\* errors ✅
- [x] Admin: Payment UI labels (method, amount, change, receipt) trong locale ✅
- [x] Admin: Order history filters và column headers dịch ✅
- [x] Admin: Receipt / summary text hỗ trợ đa ngôn ngữ (nếu in theo locale) ✅

**Deliverables:**

- ✅ Manual payment processing APIs
- ✅ Order completion flow APIs
- ✅ Order history tracking APIs
- ✅ Admin Payment Processing UI complete
- ✅ Admin Order History UI complete

### Sprint 8: Testing & MVP Deployment

**Week 15-16**

#### Testing - API

- [x] Unit tests cho core modules ✅
- [x] Integration tests cho APIs (service + Prisma mock) ✅
- [x] E2E tests cho critical flows ✅
- [ ] Test coverage > 70%

#### Testing - Admin UI

- [x] Component unit tests (Jest + Testing Library) ✅
- [x] Integration tests cho forms (Payments page) ✅
- [x] E2E tests cho critical flows (Playwright) ✅
- [x] Accessibility testing (axe-core/jest-axe trên Receipt) ✅

#### Deployment

- [x] Production environment setup (.env.production.example) ✅
- [x] Database migrations (prisma:migrate:deploy) ✅
- [x] Deployment workflow (GitHub Actions deploy.yml) ✅
- [x] Deployment scripts (scripts/deploy.sh) ✅
- [ ] Monitoring setup (basic) - config examples có sẵn
- [ ] Error tracking setup (Sentry)

#### Translate (i18n)

- [x] Rà soát UI strings (orders/new, kitchen/monitor, reports) → locale ✅
- [x] Thêm/chuẩn hóa messageKey cho API errors dùng trong Phase 4 ✅
- [x] E2E tests dùng locale (vi/en) cho assert text ✅

**Deliverables:**

- ✅ MVP fully tested (API + Admin UI)
- ✅ Production deployment
- ✅ Basic monitoring
- ✅ Error tracking

**🎉 MVP Complete!**

---

## Phase 5: Production Ready (Sprint 9-10)

**Duration**: 4 tuần
**Goal**: Real-time updates, Security, Performance cho cả API và Admin UI
**Status**: 🟢 Completed (100%)

### Sprint 9: Real-time Updates

**Week 17-18**

#### API: WebSocket Infrastructure

- [x] WebSocket server setup (Socket.io) ✅
- [x] Connection management ✅
- [x] Room/channel management ✅
- [x] JWT authentication for WebSocket ✅

#### API: Real-time Features

- [x] Real-time order updates ✅
- [x] Real-time kitchen display ✅
- [x] Real-time payment notifications ✅
- [x] EventsService for centralized event emitting ✅

#### Admin UI: Real-time Integration

- [x] Socket.io client setup ✅
- [x] WebSocket hooks (useWebSocket, useOrderEvents, etc.) ✅
- [x] WebSocketProvider for connection management ✅
- [x] Connection status indicator ✅
- [x] Auto-reconnection handling ✅

#### Admin UI: Notification System

- [x] Notification center component ✅
- [x] Notification dropdown in header ✅
- [x] Notification badge (unread count) ✅
- [x] Notification list with mark as read ✅
- [x] ScrollArea component for notification list ✅

#### Translate (i18n)

- [x] Admin: Real-time notification messages trong locale ✅
- [x] Admin: Connection status messages dịch ✅
- [x] Admin: Notification center labels ✅

**Deliverables:**

- ✅ WebSocket infrastructure complete
- ✅ Real-time order updates (API + UI)
- ✅ Real-time kitchen display (API + UI)
- ✅ Admin notification system complete

### Sprint 10: Security & Performance

**Week 19-20**

#### API: Security Enhancements

- [x] Rate limiting (ThrottlerModule + ThrottlerGuard) ✅
- [x] Strict rate limiting for auth endpoints (5 login/min) ✅
- [x] Session endpoint rate limiting (30/min) ✅
- [x] Input validation hardening ✅

#### API: Performance Optimization

- [x] Compression (gzip) ✅
- [x] Response optimization ✅

#### Admin UI: Security Enhancements

- [x] Auto-logout on token expiry ✅
- [x] Session timeout warning modal with i18n ✅
- [x] Activity-based token refresh ✅
- [x] Secure cookie handling ✅

#### Admin UI: Performance Optimization

- [x] Skeleton loading components ✅
- [x] ScrollArea component ✅

#### Translate (i18n)

- [x] Admin: Session timeout, logout warning messages trong locale ✅
- [x] Admin: Security messages i18n complete ✅

**Deliverables:**

- ✅ Enhanced security (API + UI)
- ✅ Rate limiting working
- ✅ Performance optimizations (API + UI)
- ✅ Session management complete

---

## Phase 6: Advanced Features (Sprint 11-12)

**Duration**: 4 tuần
**Goal**: Custom roles, Reporting, Promotions APIs và Admin Dashboards

### Sprint 11: Custom Roles & Reporting

**Week 21-22**

#### API: Custom Roles

- [ ] Custom role creation
- [ ] Permission assignment APIs
- [ ] Role management APIs

#### API: Basic Reporting

- [ ] Sales reports APIs
- [ ] Order analytics APIs
- [ ] Daily/weekly/monthly report APIs
- [ ] Export APIs (CSV, PDF)

#### Admin UI: Role Management Pages

- [ ] Role list page
- [ ] Role create/edit form
- [ ] Permission matrix component (checkboxes)
- [ ] Permission grouping by module
- [ ] Role assignment to users
- [ ] Role duplication feature

#### Admin UI: Reporting Dashboard

- [ ] Dashboard layout với widgets
- [ ] Sales overview chart (line/bar)
- [ ] Revenue by period widget
- [ ] Top selling items widget
- [ ] Orders by status pie chart
- [ ] Date range picker component
- [ ] Report export buttons (CSV, PDF)
- [ ] Dashboard customization (widget arrangement)

#### Translate (i18n)

- [ ] Admin: Report labels (sales, revenue, period, export) trong locale
- [ ] Admin: Chart axis labels, tooltips, empty states dịch
- [ ] Admin: Role/Permission UI bổ sung (nếu có màn hình mới) dùng i18n

**Deliverables:**

- ✅ Custom roles APIs working
- ✅ Basic reporting APIs
- ✅ Admin Role Management UI complete
- ✅ Admin Reporting Dashboard complete

### Sprint 12: Promotions & Advanced Features

**Week 23-24**

#### API: Promotions Module

- [ ] Promotion entity và repository
- [ ] Promotion creation và management APIs
- [ ] Discount application logic
- [ ] Promotion validation rules

#### API: Advanced Order Features

- [ ] Order search và advanced filtering
- [ ] Order scheduling (future orders)
- [ ] Order modifications (limited)

#### Admin UI: Promotion Management Pages

- [ ] Promotion list page
- [ ] Promotion create/edit form (wizard style)
- [ ] Discount type selection (percentage, fixed, BOGO)
- [ ] Promotion conditions builder
- [ ] Date/time range picker for validity
- [ ] Promotion status toggle
- [ ] Promotion usage statistics
- [ ] Promotion preview (how it applies)

#### Admin UI: Advanced Order Features

- [ ] Advanced search modal
- [ ] Saved filters/searches
- [ ] Order scheduling calendar view
- [ ] Scheduled orders management
- [ ] Order modification modal (for allowed changes)

#### Translate (i18n)

- [ ] Admin: Promotion form (discount type, conditions, validity) trong locale
- [ ] Admin: Advanced order search/filters labels dịch
- [ ] API: messageKey cho promotion/order validation errors

**Deliverables:**

- ✅ Promotions system APIs
- ✅ Advanced order features APIs
- ✅ Admin Promotion Management UI complete
- ✅ Enhanced order management UI

---

## Phase 7: Scale & Optimize (Sprint 13-14)

**Duration**: 4 tuần
**Goal**: Infrastructure, Monitoring, Analytics và Admin Polish

### Sprint 13: Infrastructure Improvements

**Week 25-26**

#### API: Infrastructure

- [x] Read replicas setup (documentation & config examples) ✅
- [x] CDN configuration (Nginx config examples) ✅
- [x] Load balancing (docker-compose.prod.yml với replicas) ✅
- [x] Auto-scaling setup (docker-compose.prod.yml với deploy config) ✅

#### API: Monitoring & Logging

- [x] Comprehensive logging (Winston) ✅
- [x] Metrics collection (Prometheus) ✅
- [x] Distributed tracing (OpenTelemetry setup) ✅
- [x] Alerting setup (basic) ✅

#### Admin UI: System Monitoring Pages (Super Admin)

- [x] System health dashboard ✅
- [x] API response time charts ✅
- [x] Error rate monitoring widget ✅
- [x] Active users count ✅
- [x] Database connection status ✅
- [x] Redis cache status ✅
- [x] WebSocket connection count ✅

#### Admin UI: Audit Log Pages

- [x] Audit log list với filters ✅
- [x] User activity timeline ✅
- [x] Action details modal ✅
- [x] Audit log export (CSV, PDF) ✅

#### Translate (i18n)

- [x] Admin: System monitor labels (health, metrics, errors) trong locale ✅
- [x] Admin: Audit log column headers và filter labels dịch ✅

**Deliverables:**

- ✅ Scalable infrastructure
- ✅ Complete monitoring
- ✅ Production-ready logging
- ✅ Admin System Monitoring UI (for super admin)

### Sprint 14: Analytics & Polish

**Week 27-28**

#### API: Advanced Analytics

- [x] Revenue analytics APIs ✅
- [x] Customer analytics APIs ✅
- [x] Staff performance metrics APIs ✅
- [x] Predictive analytics (basic) ✅

#### Admin UI: Advanced Analytics Dashboard

- [x] Revenue analytics page ✅
- [x] Revenue trends chart (daily/weekly/monthly) ✅
- [x] Revenue by category breakdown ✅
- [x] Peak hours heatmap ✅
- [x] Customer insights ✅
- [x] Staff performance scoreboard ✅
- [x] Comparison widgets (vs previous period) ✅
- [x] Export comprehensive reports (CSV, PDF) ✅

#### Admin UI: Polish & UX Improvements

- [ ] UI consistency review và fixes
- [ ] Animation và micro-interactions
- [x] Empty states design ✅
- [x] Error states design ✅
- [x] Loading states refinement (Skeleton components) ✅
- [x] Keyboard shortcuts ✅
- [x] Accessibility audit và fixes (WCAG 2.1) - ARIA labels added ✅
- [ ] Mobile responsive improvements
- [ ] Help tooltips và onboarding hints
- [ ] User feedback collection (optional)

#### Documentation

- [x] Admin UI user guide ✅
- [x] API documentation (Swagger/OpenAPI) - Swagger decorators có sẵn ✅
- [x] Deployment documentation ✅
- [x] Developer onboarding guide ✅

#### Translate (i18n)

- [x] Admin: Analytics dashboard (revenue, trends, heatmap) labels trong locale ✅
- [ ] Admin: Tooltips, empty/error states, help text đầy đủ vi/en
- [ ] Rà soát cuối: toàn bộ Admin UI có locale key, không hardcode string hiển thị
- [x] Tài liệu: ghi chú hướng dẫn thêm ngôn ngữ mới (locale file + routing) ✅

**Deliverables:**

- ✅ Advanced analytics APIs
- ✅ Admin Advanced Analytics Dashboard complete
- ✅ Polished Admin UI
- ✅ Complete documentation

**🎉 Full Feature Set Complete!**

---

## Milestones

### Milestone 1: Foundation Complete (End of Sprint 2)

- [x] Infrastructure setup complete ✅
- [ ] Multi-tenant isolation working
- [ ] Authentication và authorization complete (API)
- [ ] Basic user management (API)
- [ ] Admin UI foundation setup
- [ ] Admin login/logout working
- [ ] Admin User management UI complete

### Milestone 2: Core Features Complete (End of Sprint 4)

- ✅ Menu management complete (API + Admin UI)
- ✅ Table & QR management complete (API + Admin UI)
- ✅ Basic ordering flow

### Milestone 3: Order Management Complete (End of Sprint 6)

- [x] Order creation và state machine (API) ✅
- [x] Kitchen workflow working (API) ✅
- [x] Order tracking complete (API) ✅
- [x] Admin Order Management UI complete ✅
- [x] Admin Kitchen Display UI complete ✅

### Milestone 4: MVP Complete (End of Sprint 8)

- ✅ Payment processing - manual (API + Admin UI)
- ✅ Complete order lifecycle
- ✅ Production deployment (API + Admin)
- ✅ Basic testing complete (API + Admin UI)

### Milestone 5: Production Ready (End of Sprint 10)

- ✅ Real-time updates (API + Admin UI)
- ✅ Security hardened
- ✅ Performance optimized (API + Admin UI)
- ✅ Admin notification system

### Milestone 6: Advanced Features Complete (End of Sprint 12)

- ✅ Custom roles (API + Admin UI)
- ✅ Reporting và analytics (API + Admin UI)
- ✅ Promotions system (API + Admin UI)

### Milestone 7: Full System Complete (End of Sprint 14)

- ✅ Scalable infrastructure
- ✅ Complete monitoring
- ✅ Advanced analytics (API + Admin UI)
- ✅ Production-ready system
- ✅ Polished Admin UI
- ✅ Complete documentation

---

## Admin UI Page Summary

Tổng hợp tất cả pages cần build cho Admin UI:

### Phase 1 - Authentication & User Management

| Page             | Route              | Components                         |
| ---------------- | ------------------ | ---------------------------------- |
| Login            | `/login`           | LoginForm, AuthLayout              |
| Dashboard (Home) | `/`                | DashboardLayout, Sidebar, Header   |
| User List        | `/users`           | DataTable, UserFilters, Pagination |
| User Create/Edit | `/users/[id]`      | UserForm, Modal                    |
| Tenant Settings  | `/settings/tenant` | TenantForm                         |

### Phase 2 - Menu & Table Management

| Page               | Route                | Components                         |
| ------------------ | -------------------- | ---------------------------------- |
| Category List      | `/menu/categories`   | DraggableList, CategoryModal       |
| Menu Item List     | `/menu/items`        | DataTable, MenuItemFilters         |
| Menu Item Form     | `/menu/items/[id]`   | MenuItemForm, ImageUpload, Tabs    |
| Table List         | `/tables`            | TableGrid/TableList, TableModal    |
| Table Floor Plan   | `/tables/floor-plan` | FloorPlanCanvas (optional)         |
| QR Code Management | `/tables/[id]/qr`    | QRPreview, QRDownload, PrintLayout |

### Phase 3 - Order & Kitchen

| Page            | Route              | Components                             |
| --------------- | ------------------ | -------------------------------------- |
| Order List      | `/orders`          | DataTable, OrderFilters, StatusTabs    |
| Order Detail    | `/orders/[id]`     | OrderDetail, OrderTimeline, OrderItems |
| Kitchen Display | `/kitchen`         | KitchenOrderCard, ItemStatusButtons    |
| Kitchen Monitor | `/kitchen/monitor` | StatsWidgets, OrderCharts              |

### Phase 4 - Payment & History

| Page               | Route                  | Components                        |
| ------------------ | ---------------------- | --------------------------------- |
| Payment Processing | `/orders/[id]/payment` | PaymentForm, Calculator, Receipt  |
| Payment History    | `/payments`            | DataTable, PaymentFilters         |
| Order History      | `/orders/history`      | DataTable, HistoryFilters, Export |

### Phase 5 - Real-time & Notifications

| Page                | Route              | Components                             |
| ------------------- | ------------------ | -------------------------------------- |
| Notification Center | (Header component) | NotificationDropdown, NotificationList |

### Phase 6 - Roles & Reporting

| Page              | Route                  | Components                             |
| ----------------- | ---------------------- | -------------------------------------- |
| Role List         | `/settings/roles`      | DataTable, RoleModal                   |
| Role Form         | `/settings/roles/[id]` | RoleForm, PermissionMatrix             |
| Reports Dashboard | `/reports`             | Charts, DateRangePicker, ExportButtons |
| Sales Report      | `/reports/sales`       | SalesChart, SalesTable                 |
| Promotion List    | `/promotions`          | DataTable, PromotionFilters            |
| Promotion Form    | `/promotions/[id]`     | PromotionWizard, ConditionBuilder      |

### Phase 7 - Analytics & Admin

| Page                | Route           | Components                                |
| ------------------- | --------------- | ----------------------------------------- |
| Analytics Dashboard | `/analytics`    | RevenueChart, Heatmap, Comparisons        |
| System Monitor      | `/admin/system` | HealthStatus, MetricsCharts (Super Admin) |
| Audit Logs          | `/admin/audit`  | DataTable, AuditFilters (Super Admin)     |

---

## Risk Mitigation

### Technical Risks

- **Database performance**: Mitigate với indexing và query optimization từ early
- **Multi-tenant isolation**: Comprehensive testing và code review
- **Real-time scalability**: Design WebSocket architecture với Redis pub/sub từ đầu
- **Admin UI complexity**: Use component library (shadcn/ui) để accelerate development
- **State management**: TanStack Query cho server state, avoid over-engineering

### Timeline Risks

- **Scope creep**: Strict MVP definition và defer non-critical features
- **Integration issues**: Early integration testing (API + Admin UI)
- **Performance issues**: Performance testing từ Phase 5
- **UI/UX delays**: Design system setup early, component library usage

---

## Success Criteria

### MVP (End of Sprint 8)

- ✅ System có thể handle 100+ orders/day per tenant
- ✅ Multi-tenant isolation hoàn toàn
- ✅ Order lifecycle từ creation đến payment
- ✅ Kitchen workflow working
- ✅ Production deployment successful
- ✅ Admin UI fully functional cho core features
- ✅ Admin UI responsive (tablet + desktop)

### Full System (End of Sprint 14)

- ✅ System có thể handle 1000+ orders/day per tenant
- ✅ Real-time updates working
- ✅ Advanced features complete
- ✅ Scalable và production-ready
- ✅ Complete monitoring và analytics
- ✅ Polished Admin UI với great UX
- ✅ Admin UI accessible (WCAG 2.1 AA)
- ✅ Complete documentation (API + Admin UI)
