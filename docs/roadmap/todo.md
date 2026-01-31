# Todo List & Roadmap

Danh sách tổng hợp tất cả tasks và roadmap phát triển tính năng.

## Priority Levels

- **Critical**: Tính năng quan trọng nhất, phải có trong MVP
- **High**: Tính năng quan trọng, ưu tiên cao sau MVP
- **Medium**: Tính năng hữu ích, phát triển sau
- **Low**: Tính năng nice-to-have, phát triển khi có thời gian

---

## Critical Priority

### Core Platform - API

- [ ] Multi-tenant isolation hoàn chỉnh
- [ ] JWT authentication
- [ ] Basic RBAC với system roles
- [ ] Tenant Admin user management

### Core Platform - Admin UI

- [ ] Admin UI foundation (shadcn/ui, Tailwind, TanStack Query)
- [ ] Base layout (Sidebar, Header, Main content)
- [ ] Login page với form validation
- [ ] Auth guard và protected routes
- [ ] User management pages (list, create, edit)

### Infrastructure Setup ✅

- [x] Project setup (NestJS, Next.js, Turborepo) ✅
- [x] Database setup (PostgreSQL, Prisma) ✅
- [x] Docker Compose configuration ✅
- [x] Environment configuration ✅
- [x] Documentation structure ✅

### Order Management - API

- [ ] Order creation với items
- [ ] Order state machine (PENDING → CONFIRMED → COMPLETED)
- [ ] Order cancellation
- [ ] Order history

### Order Management - Admin UI

- [ ] Order list page với filters và status tabs
- [ ] Order detail view với timeline
- [ ] Order actions (confirm, cancel, complete)
- [ ] Order search và filtering

### Menu Management - API

- [ ] Category CRUD
- [ ] Menu item CRUD
- [ ] Menu item availability toggle

### Menu Management - Admin UI

- [ ] Category list với drag-drop reorder
- [ ] Menu item list với DataTable
- [ ] Menu item create/edit form
- [ ] Image upload component
- [ ] Menu preview

### Table & QR - API

- [ ] Table CRUD
- [ ] QR code generation cho tables
- [ ] QR code scanning flow (conceptual)

### Table & QR - Admin UI

- [ ] Table list với grid/list view
- [ ] Table create/edit modal
- [ ] QR code generate/preview
- [ ] QR code download (PNG/SVG)
- [ ] QR code print layout

### Kitchen Workflow - API

- [ ] Kitchen display (view orders)
- [ ] Update order item status
- [ ] Order status auto-update

### Kitchen Workflow - Admin UI

- [ ] Kitchen display page (full-screen optimized)
- [ ] Order card với item status buttons
- [ ] Auto-refresh mechanism
- [ ] Audio notification on new orders
- [ ] Time elapsed indicator

---

## High Priority

### Authentication & Security - API

- [ ] Refresh tokens
- [ ] Token revocation
- [ ] Password reset flow
- [ ] Rate limiting

### Authentication & Security - Admin UI

- [ ] Refresh token handling
- [ ] Session timeout warning
- [ ] Auto-logout on expiry

### Order Management - API (Advanced)

- [ ] Order modifications sau CONFIRMED (cancellation only)
- [ ] Order search và filtering
- [ ] Order reports

### Order Management - Admin UI (Advanced)

- [ ] Advanced search modal
- [ ] Order export (CSV/PDF)
- [ ] Saved filters

### Payment - API

- [ ] Manual payment processing
- [ ] Multiple payment methods
- [ ] Payment reconciliation

### Payment - Admin UI

- [ ] Payment processing modal
- [ ] Payment method selection
- [ ] Amount calculator
- [ ] Split bill (basic)
- [ ] Receipt preview
- [ ] Payment history list

### Real-time Updates - API

- [ ] WebSocket support
- [ ] Real-time order updates
- [ ] Real-time kitchen display

### Real-time Updates - Admin UI

- [ ] Socket.io client integration
- [ ] Real-time order updates in Order List
- [ ] Real-time Kitchen Display
- [ ] Notification dropdown
- [ ] Toast notifications
- [ ] Connection status indicator

---

## Medium Priority

### Advanced Features - API

- [ ] Custom roles và permissions
- [ ] Menu versioning
- [ ] Promotions/discounts
- [ ] Customer accounts
- [ ] Order scheduling (future orders)

### Advanced Features - Admin UI

- [ ] Role management pages
- [ ] Permission matrix UI
- [ ] Promotion management pages
- [ ] Promotion wizard form
- [ ] Scheduled orders calendar

### Reporting - API

- [ ] Sales reports
- [ ] Inventory reports
- [ ] Staff performance metrics
- [ ] Analytics dashboard APIs

### Reporting - Admin UI

- [ ] Reports dashboard với widgets
- [ ] Sales charts (line/bar)
- [ ] Revenue by period widget
- [ ] Top selling items widget
- [ ] Date range picker
- [ ] Report export

### Integration - API

- [ ] Payment gateway integration
- [ ] Email notifications
- [ ] SMS notifications (future)

---

## Low Priority

### Nice-to-have - API

- [ ] Multi-location support (one tenant, multiple locations)
- [ ] Table reservation system
- [ ] Customer loyalty program
- [ ] Mobile app for customers
- [ ] Advanced analytics và insights

### Nice-to-have - Admin UI

- [ ] Table floor plan editor
- [ ] Drag-drop table positioning
- [ ] Customer insights dashboard
- [ ] Staff performance scoreboard
- [ ] Peak hours heatmap

### Infrastructure

- [ ] Redis caching layer
- [ ] Read replicas cho reporting
- [ ] CDN cho static assets
- [ ] Comprehensive logging (Winston/Pino)
- [ ] Metrics collection (Prometheus)
- [ ] Distributed tracing (OpenTelemetry)

### Admin UI Polish

- [ ] Keyboard shortcuts
- [ ] Accessibility audit (WCAG 2.1)
- [ ] Mobile responsive improvements
- [ ] Onboarding tooltips
- [ ] Empty states design
- [ ] Error states design
- [ ] Animation/micro-interactions

---

## MVP Scope

### Must have - API:

- Multi-tenant isolation
- Basic authentication (JWT)
- Basic RBAC (system roles only)
- Menu management (CRUD)
- Table management với QR codes
- Order creation và basic state machine
- Kitchen workflow (view orders, update status)
- Manual payment processing

### Must have - Admin UI:

- Login/logout
- User management (CRUD)
- Menu management (categories, items)
- Table management với QR codes
- Order management (list, detail, actions)
- Kitchen display
- Payment processing

### Deferred:

- Refresh tokens
- Custom roles
- Payment gateway integration
- Real-time WebSocket updates (polling-based for MVP)
- Advanced reporting
- Customer accounts
- Promotions

---

## Admin UI Component Library

### Base Components (Phase 1)

- [ ] Button variants
- [ ] Input fields
- [ ] Form components (react-hook-form + zod)
- [ ] Modal/Dialog
- [ ] Dropdown menu
- [ ] Toast notifications
- [ ] Loading spinner/skeleton

### Data Display (Phase 2)

- [ ] DataTable (TanStack Table)
- [ ] Pagination
- [ ] Badge/Status indicator
- [ ] Card component
- [ ] Tabs component

### Navigation (Phase 1)

- [ ] Sidebar với collapsible sections
- [ ] Header với user menu
- [ ] Breadcrumbs
- [ ] Mobile navigation

### Charts (Phase 6)

- [ ] Line chart
- [ ] Bar chart
- [ ] Pie chart
- [ ] Area chart
