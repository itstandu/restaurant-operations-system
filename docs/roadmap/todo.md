# Todo & Priority Summary

> **Nguồn chi tiết:** Timeline và checklist đầy đủ theo từng phase/sprint nằm ở [development-phases.md](./development-phases.md). File này chỉ tóm tắt theo **priority** và **MVP scope** để tra cứu nhanh.

## Priority Levels

- **Critical**: Phải có trong MVP
- **High**: Ưu tiên sau MVP
- **Medium**: Hữu ích, làm sau
- **Low**: Nice-to-have

---

## Critical (MVP) – Đã hoàn thành theo Phase 1–3

### Infrastructure ✅

- [x] Project setup (NestJS, Next.js, Turborepo)
- [x] Database (PostgreSQL, Prisma), Docker Compose, env, docs

### Core Platform – API ✅

- [x] Multi-tenant isolation (TenantGuard)
- [x] JWT authentication, RBAC, system roles
- [x] Tenant CRUD, User CRUD, Role & Permission

### Core Platform – Admin UI ✅

- [x] Foundation (shadcn/ui, Tailwind, TanStack Query), layout (Sidebar, Header)
- [x] Login, auth guard, User management, Role management, Tenant settings
- [x] i18n (next-intl, locale vi/en), Translate cho Phase 1–3

### Menu – API & Admin UI ✅

- [x] Category CRUD, display order; MenuItem CRUD, availability, image URL
- [x] Category list (drag-drop), Menu item list/form, search, filter, menu preview
- [x] Schema name/description Json (vi/en) cho Category, MenuItem, Tenant, Role

### Table & QR – API & Admin UI ✅

- [x] Table CRUD; QR generation, resolution, image, download, print
- [x] Table list, create/edit, bulk create; QR generate/preview/download/print

### Order & Kitchen – API & Admin UI ✅

- [x] Order creation, state machine, confirmation, cancellation; OrderItem status
- [x] Kitchen display API, order item status updates, auto-update
- [x] Order list/detail, status tabs, actions, search, export; Kitchen KDS, Kanban, notifications

---

## High (Sau MVP – Phase 4–5)

- [ ] **Payment**: Manual payment API + Admin UI (processing, receipt, history)
- [ ] **Testing & Deploy**: Unit/integration/E2E, production deploy (Phase 4)
- [ ] **Refresh tokens**, token revocation, session timeout (Phase 5)
- [ ] **Real-time**: WebSocket, live order/kitchen, notification center (Phase 5)

---

## Medium (Phase 6)

- [ ] Custom roles & permission matrix UI
- [ ] Reporting APIs + Admin dashboard (sales, revenue, export)
- [ ] Promotions/discounts API + Admin UI
- [ ] Order scheduling, advanced search/filters

---

## Low (Phase 7 hoặc backlog)

- [ ] Redis cache, read replicas, CDN, logging, metrics, tracing
- [ ] Admin polish: keyboard shortcuts, accessibility, empty/error states, tooltips
- [ ] Nice-to-have: floor plan, loyalty, mobile app, advanced analytics

---

## MVP Scope (tham chiếu)

**Đã có (Phase 1–3):** Auth, User/Role/Tenant, Menu, Table/QR, Order, Kitchen.

**Còn lại cho MVP (Phase 4):** Manual payment, order history, testing, deployment.

**Deferred (sau MVP):** Refresh token, custom roles, payment gateway, real-time (dùng polling cho MVP), reporting nâng cao, promotions, customer accounts.

---

## Khi cần chi tiết

- **Theo thời gian / sprint:** dùng [development-phases.md](./development-phases.md).
- **Theo mức ưu tiên / backlog:** dùng file này.
