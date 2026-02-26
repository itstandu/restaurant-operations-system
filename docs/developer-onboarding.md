# Developer Onboarding Guide

Hướng dẫn cho developers mới tham gia dự án Restaurant Operations System.

## Mục lục

1. [Giới thiệu](#giới-thiệu)
2. [Tech Stack](#tech-stack)
3. [Setup Development Environment](#setup-development-environment)
4. [Project Structure](#project-structure)
5. [Development Workflow](#development-workflow)
6. [Coding Standards](#coding-standards)
7. [Testing](#testing)
8. [Common Tasks](#common-tasks)
9. [Resources](#resources)

---

## Giới thiệu

Restaurant Operations System là một multi-tenant SaaS platform cho quản lý nhà hàng với QR-based ordering.

### Kiến trúc

- **Backend**: NestJS API với PostgreSQL
- **Frontend**: Next.js Admin UI
- **Monorepo**: Turborepo
- **Database**: PostgreSQL với Prisma ORM
- **Real-time**: Socket.io WebSocket

---

## Tech Stack

### Backend (API)

- **Framework**: NestJS 11.x
- **Language**: TypeScript 5.x
- **ORM**: Prisma 7.x
- **Database**: PostgreSQL 16
- **Authentication**: JWT với HTTP-only cookies
- **Real-time**: Socket.io
- **Validation**: class-validator, class-transformer
- **Testing**: Jest

### Frontend (Admin)

- **Framework**: Next.js 16.x (App Router)
- **Language**: TypeScript 5.x
- **UI Library**: shadcn/ui + Tailwind CSS
- **State Management**: TanStack Query (server state)
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts
- **i18n**: next-intl
- **Testing**: Jest + React Testing Library

### Infrastructure

- **Monorepo**: Turborepo
- **Package Manager**: pnpm
- **Containerization**: Docker
- **CI/CD**: GitHub Actions

---

## Setup Development Environment

### Prerequisites

- Node.js >= 18
- pnpm >= 8.15.5
- Docker & Docker Compose
- PostgreSQL 16 (hoặc dùng Docker)
- Git

### Step 1: Clone Repository

```bash
git clone <repository-url>
cd restaurant-operations-system
```

### Step 2: Install Dependencies

```bash
pnpm install
```

### Step 3: Setup Database

```bash
# Start PostgreSQL với Docker
pnpm run docker:up

# Hoặc dùng PostgreSQL local
# Tạo database: restaurant_db
createdb restaurant_db
```

### Step 4: Configure Environment

```bash
# Copy example env files
cp apps/api/.env.example apps/api/.env
cp apps/admin/.env.example apps/admin/.env

# Edit .env files với thông tin của bạn
```

### Step 5: Run Migrations & Seed

```bash
# From repo root
pnpm prisma:generate
pnpm prisma:migrate:deploy
pnpm prisma:seed
```

### Step 6: Start Development Servers

```bash
# Từ root directory
pnpm run dev

# Hoặc chạy riêng lẻ
cd apps/api && pnpm run dev      # API: http://localhost:8080
cd apps/admin && pnpm run dev    # Admin: http://localhost:3333
```

### Step 7: Verify Setup

1. API: http://localhost:8080/health
2. Admin UI: http://localhost:3333
3. Login với: `admin@demo.com` / `admin123`

---

## Project Structure

```
restaurant-operations-system/
├── apps/
│   ├── api/                 # NestJS Backend API
│   │   ├── src/
│   │   │   ├── auth/        # Authentication module
│   │   │   ├── order/       # Order management
│   │   │   ├── menu-item/   # Menu items
│   │   │   ├── category/    # Categories
│   │   │   ├── table/       # Tables
│   │   │   ├── kitchen/     # Kitchen workflow
│   │   │   ├── payment/     # Payment processing
│   │   │   ├── analytics/   # Analytics APIs
│   │   │   ├── monitoring/  # System monitoring
│   │   │   ├── audit-log/   # Audit logging
│   │   │   └── common/      # Shared utilities
│   │   └── prisma/          # Prisma schema & migrations
│   │
│   └── admin/               # Next.js Admin UI
│       ├── app/             # App Router pages
│       ├── components/      # React components
│       ├── lib/             # Utilities & API clients
│       └── public/          # Static assets
│
├── packages/
│   ├── @repo/eslint-config/     # Shared ESLint config
│   └── @repo/typescript-config/ # Shared TypeScript config
│
└── docs/                    # Documentation
```

---

## Development Workflow

### 1. Create Feature Branch

```bash
git checkout -b feat/your-feature-name
```

### 2. Make Changes

- Write code
- Follow coding standards
- Add tests
- Update documentation if needed

### 3. Run Checks

```bash
# Lint
pnpm run lint

# Format check
pnpm run format:check

# Type check
pnpm run type-check

# Tests
pnpm run test

# All checks
pnpm run check:all
```

### 4. Commit Changes

```bash
git add .
git commit -m "feat(module): description of changes"
```

**Commit Message Format:**

- `feat(module):` - New feature
- `fix(module):` - Bug fix
- `docs(module):` - Documentation
- `refactor(module):` - Code refactoring
- `test(module):` - Tests
- `chore(module):` - Chores

### 5. Push and Create PR

```bash
git push origin feat/your-feature-name
```

Create Pull Request trên GitHub.

---

## Coding Standards

### TypeScript

- Use strict mode
- Prefer interfaces over types for objects
- Use `const` assertions where possible
- Avoid `any`, use `unknown` if needed

### NestJS (Backend)

- Use dependency injection
- Follow module pattern
- Use DTOs for validation
- Use guards for authorization
- Use interceptors for cross-cutting concerns

**Example:**

```typescript
@Controller('orders')
@UseGuards(JwtAuthGuard, TenantGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
  @ApiOperation({ summary: 'List orders' })
  findAll(@TenantId() tenantId: string, @Query() query: OrderQueryDto) {
    return this.orderService.findAll(tenantId, query);
  }
}
```

### Next.js (Frontend)

- Use Server Components by default
- Use Client Components only when needed (`'use client'`)
- Use TanStack Query for server state
- Use React Hook Form for forms
- Follow shadcn/ui component patterns

**Example:**

```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { ordersApi } from '@/lib/orders-api';

export default function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersApi.getAll(),
  });

  if (isLoading) return <Skeleton />;

  return <div>{/* ... */}</div>;
}
```

### Naming Conventions

- **Files**: kebab-case (`order-service.ts`)
- **Components**: PascalCase (`OrderList.tsx`)
- **Functions**: camelCase (`getOrders`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_ORDERS`)
- **Types/Interfaces**: PascalCase (`OrderStatus`)

---

## Testing

### Backend Tests

```bash
cd apps/api
pnpm test                    # Run all tests
pnpm test:watch             # Watch mode
pnpm test:ci                # CI mode
```

**Test Structure:**

```typescript
describe('OrderService', () => {
  let service: OrderService;
  let prisma: PrismaService;

  beforeEach(async () => {
    // Setup
  });

  it('should create order', async () => {
    // Test
  });
});
```

### Frontend Tests

```bash
cd apps/admin
pnpm test                    # Run all tests
pnpm test:watch             # Watch mode
```

**Test Structure:**

```typescript
import { render, screen } from '@testing-library/react';
import OrdersPage from './page';

describe('OrdersPage', () => {
  it('renders orders list', () => {
    render(<OrdersPage />);
    expect(screen.getByText('Orders')).toBeInTheDocument();
  });
});
```

### E2E Tests

**API E2E** (auth, order, health) — cần Postgres + seed:

```bash
pnpm docker:up
pnpm prisma:migrate:deploy && pnpm prisma:seed
pnpm --filter api test:e2e
```

**Admin E2E** (Playwright — login form locale vi/en):

```bash
pnpm exec playwright install chromium   # Lần đầu
pnpm --filter admin test:e2e           # Smoke tests (form labels)

# Full flow (login success/error) — cần API + Admin đang chạy:
E2E_API_READY=1 pnpm --filter admin test:e2e
```

---

## Common Tasks

### Add New API Endpoint

1. Create DTO:

```typescript
// apps/api/src/module/dto/create-item.dto.ts
export class CreateItemDto {
  @IsString()
  name: string;
}
```

2. Add Service Method:

```typescript
// apps/api/src/module/module.service.ts
async create(tenantId: string, dto: CreateItemDto) {
  return this.prisma.item.create({
    data: { tenantId, ...dto },
  });
}
```

3. Add Controller Endpoint:

```typescript
// apps/api/src/module/module.controller.ts
@Post()
create(@TenantId() tenantId: string, @Body() dto: CreateItemDto) {
  return this.service.create(tenantId, dto);
}
```

### Add New Admin Page

1. Create Page:

```typescript
// apps/admin/app/[locale]/(dashboard)/items/page.tsx
export default function ItemsPage() {
  return <div>Items Page</div>;
}
```

2. Add API Client:

```typescript
// apps/admin/lib/items-api.ts
export const itemsApi = {
  getAll: () => api.get('/items'),
};
```

3. Add to Sidebar:

```typescript
// apps/admin/components/sidebar.tsx
{ label: 'Items', href: '/items', icon: Package },
```

### Add Database Migration

```bash
cd apps/api
pnpm prisma:migrate dev --name add_new_field
```

### Add i18n Translation

1. Add to locale files:

```json
// apps/admin/messages/vi.json
{
  "UI": {
    "items": {
      "title": "Quản lý Món ăn"
    }
  }
}
```

2. Use in component:

```typescript
const t = useTranslations('UI.items');
<h1>{t('title')}</h1>
```

---

## Resources

### Documentation

- [NestJS Documentation](https://docs.nestjs.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [TanStack Query](https://tanstack.com/query/latest)
- [shadcn/ui](https://ui.shadcn.com/)

### Internal Documentation

- [Architecture](./architecture/README.md)
- [API Design](./api/api-design.md)
- [Database Schema](./architecture/database-schema.md)
- [Development Phases](./roadmap/development-phases.md)

### Tools

- **API Docs**: http://localhost:8080/api (Swagger)
- **Prisma Studio**: `cd apps/api && pnpm prisma:studio`
- **Database**: PostgreSQL on localhost:5432

---

## Getting Help

- **Slack**: #restaurant-ops-dev
- **Email**: dev@restaurant-ops.com
- **Code Review**: Tag @team-leads in PR

---

## Next Steps

1. ✅ Setup development environment
2. ✅ Read architecture documentation
3. ✅ Pick a small task from backlog
4. ✅ Create feature branch
5. ✅ Make changes and submit PR
6. ✅ Get code review feedback
7. ✅ Merge and deploy

Welcome to the team! 🎉
