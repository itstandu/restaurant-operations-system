# Progress Tracking

Theo dõi tiến độ phát triển hệ thống Restaurant Operations System.

## Tổng quan

**Current Status**: 🟡 Phase 1 - Foundation (In Progress)  
**Completion**: ~5%  
**Last Updated**: 2026-01-31

---

## Phase 1: Foundation (Sprint 1-2)

**Status**: 🟡 In Progress  
**Progress**: 20%

### Infrastructure Setup ✅

- [x] Project setup (NestJS, Next.js, Turborepo) ✅
- [x] Database setup (PostgreSQL, Prisma) ✅
- [x] Docker Compose configuration ✅
- [x] Environment configuration ✅
- [x] Documentation structure ✅
- [ ] CI/CD pipeline setup (basic)

### API: IAM - Tenant Module ⚪

- [ ] Tenant entity và repository
- [ ] Tenant CRUD APIs
- [ ] Tenant context resolution
- [ ] Multi-tenant isolation middleware

### API: IAM - User Module ⚪

- [ ] User entity và repository
- [ ] User CRUD APIs
- [ ] User status management

### API: IAM - Authentication Module ⚪

- [ ] JWT token generation
- [ ] Login/Logout APIs
- [ ] Token validation guard
- [ ] Password hashing (bcrypt)

### API: IAM - Role & Permission Module ⚪

- [ ] Role và Permission entities
- [ ] System roles setup
- [ ] Permission checking guard
- [ ] RBAC implementation

### Admin UI: Foundation Setup ⚪

- [ ] Admin app structure (Next.js App Router)
- [ ] UI component library setup (shadcn/ui)
- [ ] Tailwind CSS configuration
- [ ] Base layout components (Sidebar, Header, Main)
- [ ] Theme setup (light/dark mode)
- [ ] API client setup (axios/fetch wrapper)
- [ ] TanStack Query provider setup

### Admin UI: Authentication Pages ⚪

- [ ] Login page với form validation
- [ ] Logout functionality
- [ ] Auth context/provider
- [ ] Protected route wrapper (AuthGuard)
- [ ] Token storage (HTTP-only cookies)
- [ ] Auto-redirect logic

### Admin UI: User Management Pages ⚪

- [ ] User list page với DataTable
- [ ] User create/edit form modal
- [ ] User detail page
- [ ] User status toggle
- [ ] User search và filter
- [ ] Pagination component

---

## Phase 2: Core Features (Sprint 3-4)

**Status**: 🔴 Not Started  
**Progress**: 0%

### API: Menu Management ⚪

- [ ] Category Module
- [ ] Menu Item Module
- [ ] Availability toggle

### API: Table & QR Management ⚪

- [ ] Table Module
- [ ] QR Code Module
- [ ] QR code generation

### Admin UI: Menu Management ⚪

- [ ] Category list page với drag-drop reorder
- [ ] Category create/edit modal
- [ ] Menu item list page với DataTable
- [ ] Menu item create/edit form
- [ ] Image upload component
- [ ] Menu preview component

### Admin UI: Table & QR Management ⚪

- [ ] Table list page với grid/list view
- [ ] Table create/edit modal
- [ ] QR code list per table
- [ ] QR code generate/download
- [ ] QR code print layout

---

## Phase 3: Kitchen & Workflow (Sprint 5-6)

**Status**: 🔴 Not Started  
**Progress**: 0%

### API: Order Management ⚪

- [ ] Order Core Module
- [ ] Order State Machine Module
- [ ] Order History Module

### API: Kitchen Workflow ⚪

- [ ] Kitchen Display Module
- [ ] Order Item Status Module

### Admin UI: Order Management ⚪

- [ ] Order list page với DataTable
- [ ] Order status filter tabs
- [ ] Order detail page/modal
- [ ] Order timeline component
- [ ] Order actions (confirm, cancel)

### Admin UI: Kitchen Display ⚪

- [ ] Kitchen display page (full-screen)
- [ ] Order card component
- [ ] Order item status buttons
- [ ] Auto-refresh mechanism
- [ ] Audio notification

---

## Phase 4: MVP Completion (Sprint 7-8)

**Status**: 🔴 Not Started  
**Progress**: 0%

### API: Payment & Testing ⚪

- [ ] Payment Module (Manual)
- [ ] Testing (Unit, Integration, E2E)
- [ ] Production Deployment

### Admin UI: Payment ⚪

- [ ] Payment processing modal
- [ ] Payment method selection
- [ ] Receipt preview
- [ ] Payment history list

### Admin UI: Testing ⚪

- [ ] Component unit tests
- [ ] Integration tests
- [ ] E2E tests (Playwright)

---

## Completed Features ✅

### Infrastructure ✅

- ✅ Monorepo setup với Turborepo
- ✅ NestJS backend API structure
- ✅ Next.js frontend structure (Admin app exists)
- ✅ PostgreSQL database với Docker
- ✅ Prisma ORM setup
- ✅ TypeScript configuration
- ✅ ESLint và Prettier setup
- ✅ Husky pre-commit hooks
- ✅ Documentation structure hoàn chỉnh

---

## Next Steps

### Immediate (Sprint 1 - Week 1-2)

1. **Database Schema Design**
   - [ ] Design Prisma schema cho Tenant, User, Role, Permission
   - [ ] Create initial migrations
   - [ ] Setup database indexes

2. **API: IAM - Tenant Module**
   - [ ] Create Tenant entity
   - [ ] Implement TenantRepository
   - [ ] Create TenantService
   - [ ] Create TenantController với CRUD APIs

3. **API: IAM - User Module**
   - [ ] Create User entity
   - [ ] Implement UserRepository
   - [ ] Create UserService
   - [ ] Create UserController với CRUD APIs

4. **Multi-tenant Middleware**
   - [ ] Create TenantGuard
   - [ ] Implement tenant context resolution
   - [ ] Add tenantId filter to all queries

5. **Admin UI: Foundation**
   - [ ] Setup shadcn/ui components
   - [ ] Create base layout (Sidebar, Header)
   - [ ] Setup TanStack Query
   - [ ] Create API client

---

## Statistics

### Overall Progress

| Module           | API Progress | Admin UI Progress |
| ---------------- | ------------ | ----------------- |
| Infrastructure   | 100% ✅      | 10% ⚪            |
| IAM              | 0% ⚪        | 0% ⚪             |
| Menu Management  | 0% ⚪        | 0% ⚪             |
| Table & QR       | 0% ⚪        | 0% ⚪             |
| Order Management | 0% ⚪        | 0% ⚪             |
| Kitchen Workflow | 0% ⚪        | 0% ⚪             |
| Payment          | 0% ⚪        | 0% ⚪             |
| Testing          | 0% ⚪        | 0% ⚪             |
| Deployment       | 0% ⚪        | 0% ⚪             |

### MVP Progress

| Phase   | API Progress | Admin UI Progress | Overall |
| ------- | ------------ | ----------------- | ------- |
| Phase 1 | 20% 🟡       | 5% ⚪             | 12% 🟡  |
| Phase 2 | 0% ⚪        | 0% ⚪             | 0% ⚪   |
| Phase 3 | 0% ⚪        | 0% ⚪             | 0% ⚪   |
| Phase 4 | 0% ⚪        | 0% ⚪             | 0% ⚪   |

**MVP Overall**: ~5%

---

## Admin UI Pages Status

| Page            | Status         | Route                  |
| --------------- | -------------- | ---------------------- |
| Login           | ⚪ Not Started | `/login`               |
| Dashboard       | ⚪ Not Started | `/`                    |
| User List       | ⚪ Not Started | `/users`               |
| User Form       | ⚪ Not Started | `/users/[id]`          |
| Category List   | ⚪ Not Started | `/menu/categories`     |
| Menu Item List  | ⚪ Not Started | `/menu/items`          |
| Menu Item Form  | ⚪ Not Started | `/menu/items/[id]`     |
| Table List      | ⚪ Not Started | `/tables`              |
| QR Management   | ⚪ Not Started | `/tables/[id]/qr`      |
| Order List      | ⚪ Not Started | `/orders`              |
| Order Detail    | ⚪ Not Started | `/orders/[id]`         |
| Kitchen Display | ⚪ Not Started | `/kitchen`             |
| Payment         | ⚪ Not Started | `/orders/[id]/payment` |

---

## Notes

- Project đã có infrastructure setup hoàn chỉnh
- Documentation đã được tạo đầy đủ
- Admin app (Next.js) đã được tạo nhưng chưa có UI components
- Cần bắt đầu implement IAM modules (API) song song với Admin UI foundation
- Database schema cần được design và implement
