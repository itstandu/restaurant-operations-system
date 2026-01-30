# Restaurant Operations System

Multi-tenant SaaS platform for restaurant operations with QR-based ordering.

## Documentation

📖 **[Complete Documentation](./docs/README.md)**

Tài liệu đầy đủ về hệ thống được tổ chức thành các phần:

- **[Architecture](./docs/architecture/)** - Kiến trúc hệ thống, tech stack, multi-tenant design
- **[Design](./docs/design/)** - DDD structure, bounded contexts, core concepts
- **[Features](./docs/features/)** - Chi tiết các tính năng
- **[API](./docs/api/)** - API design và reference
- **[Requirements](./docs/requirements/)** - Yêu cầu chức năng và phi chức năng
- **[Roadmap](./docs/roadmap/)** - Roadmap phát triển tính năng

## Project Structure

This is a Turborepo monorepo containing:

```
.
├── apps/
│   ├── api/          # NestJS backend API
│   └── admin/        # Next.js admin frontend
└── packages/
    ├── @repo/api/              # Shared API types, DTOs, entities
    ├── @repo/ui/               # Shared React components
    ├── @repo/eslint-config/    # Shared ESLint configurations
    └── @repo/typescript-config/ # Shared TypeScript configurations
```

## Tech Stack

**Backend:**

- NestJS 11.x
- Prisma 7.x (ORM)
- PostgreSQL 16
- TypeScript 5.x

**Frontend:**

- Next.js 16.x
- React 19.x
- TypeScript 5.x

**Infrastructure:**

- Docker & Docker Compose
- Turborepo
- pnpm

## Getting Started

### Prerequisites

- Node.js >= 18
- pnpm >= 8.15.5
- Docker & Docker Compose (for local database)

### Setup

1. **Install dependencies:**

   ```bash
   pnpm install
   ```

2. **Start PostgreSQL:**

   ```bash
   pnpm run docker:up
   ```

3. **Setup database:**

   ```bash
   cd apps/api
   pnpm prisma:migrate
   pnpm prisma:generate
   ```

4. **Start development servers:**

   ```bash
   pnpm run dev
   ```

   This will start:
   - API server at `http://localhost:8080`
   - Admin frontend at `http://localhost:3333`

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/restaurant_db?schema=public

# API
API_PORT=8080

# Admin
ADMIN_PORT=3333
```

## Available Commands

### Development

```bash
# Start all apps in development mode
pnpm run dev

# Start only API
cd apps/api && pnpm run dev

# Start only admin
cd apps/admin && pnpm run dev
```

### Build

```bash
# Build all apps and packages
pnpm run build
```

### Code Quality

```bash
# Lint all code
pnpm run lint

# Fix linting issues
pnpm run lint:fix

# Format code
pnpm format

# Type check
pnpm run type-check

# Run all checks
pnpm run check:all
```

### Database

```bash
# Run migrations
cd apps/api && pnpm prisma:migrate

# Generate Prisma client
cd apps/api && pnpm prisma:generate

# Open Prisma Studio
cd apps/api && pnpm prisma:studio
```

### Docker

```bash
# Start services
pnpm run docker:up

# Stop services
pnpm run docker:down

# View logs
pnpm run docker:logs

# Development with hot reload
pnpm run docker:dev
```

## License

UNLICENSED
