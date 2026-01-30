# Todo List & Roadmap

Danh sách tổng hợp tất cả tasks và roadmap phát triển tính năng.

## Priority Levels

- **Critical**: Tính năng quan trọng nhất, phải có trong MVP
- **High**: Tính năng quan trọng, ưu tiên cao sau MVP
- **Medium**: Tính năng hữu ích, phát triển sau
- **Low**: Tính năng nice-to-have, phát triển khi có thời gian

## Critical Priority

### Core Platform

- [ ] Multi-tenant isolation hoàn chỉnh
- [ ] JWT authentication
- [ ] Basic RBAC với system roles
- [ ] Tenant Admin user management

### Infrastructure Setup ✅

- [x] Project setup (NestJS, Next.js, Turborepo) ✅
- [x] Database setup (PostgreSQL, Prisma) ✅
- [x] Docker Compose configuration ✅
- [x] Environment configuration ✅
- [x] Documentation structure ✅

### Order Management

- [ ] Order creation với items
- [ ] Order state machine (PENDING → CONFIRMED → COMPLETED)
- [ ] Order cancellation
- [ ] Order history

### Menu Management

- [ ] Category CRUD
- [ ] Menu item CRUD
- [ ] Menu item availability toggle

### Table & QR

- [ ] Table CRUD
- [ ] QR code generation cho tables
- [ ] QR code scanning flow (conceptual)

### Kitchen Workflow

- [ ] Kitchen display (view orders)
- [ ] Update order item status
- [ ] Order status auto-update

## High Priority

### Authentication & Security

- [ ] Refresh tokens
- [ ] Token revocation
- [ ] Password reset flow
- [ ] Rate limiting

### Order Management

- [ ] Order modifications sau CONFIRMED (cancellation only)
- [ ] Order search và filtering
- [ ] Order reports

### Payment

- [ ] Payment processing integration
- [ ] Multiple payment methods
- [ ] Payment reconciliation

### Real-time Updates

- [ ] WebSocket support
- [ ] Real-time order updates
- [ ] Real-time kitchen display

## Medium Priority

### Advanced Features

- [ ] Custom roles và permissions
- [ ] Menu versioning
- [ ] Promotions/discounts
- [ ] Customer accounts
- [ ] Order scheduling (future orders)

### Reporting

- [ ] Sales reports
- [ ] Inventory reports
- [ ] Staff performance metrics
- [ ] Analytics dashboard

### Integration

- [ ] Payment gateway integration
- [ ] Email notifications
- [ ] SMS notifications (future)

## Low Priority

### Nice-to-have

- [ ] Multi-location support (one tenant, multiple locations)
- [ ] Table reservation system
- [ ] Customer loyalty program
- [ ] Mobile app for customers
- [ ] Advanced analytics và insights

### Infrastructure

- [ ] Redis caching layer
- [ ] Read replicas cho reporting
- [ ] CDN cho static assets
- [ ] Comprehensive logging (Winston/Pino)
- [ ] Metrics collection (Prometheus)
- [ ] Distributed tracing (OpenTelemetry)

## MVP Scope

**Must have:**

- Multi-tenant isolation
- Basic authentication (JWT)
- Basic RBAC (system roles only)
- Menu management (CRUD)
- Table management với QR codes
- Order creation và basic state machine
- Kitchen workflow (view orders, update status)

**Deferred:**

- Refresh tokens
- Custom roles
- Payment processing (manual settlement)
- Real-time WebSocket updates (polling-based)
- Advanced reporting
- Customer accounts
