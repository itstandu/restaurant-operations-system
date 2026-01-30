# Tech Stack

Chi tiết về công nghệ sử dụng trong hệ thống.

## Backend

### NestJS 11.x

- **Framework**: Node.js framework với TypeScript
- **Lý do chọn**:
  - Built-in dependency injection
  - Modular architecture
  - Decorator-based (clean code)
  - TypeScript-first
  - Excellent for large teams

### Prisma 7.x

- **ORM**: Type-safe database client
- **Lý do chọn**:
  - Type safety từ database schema
  - Migration management
  - Query builder mạnh mẽ
  - Good developer experience

### PostgreSQL 16

- **Database**: Relational database
- **Lý do chọn**:
  - ACID transactions
  - JSONB cho metadata động
  - Strong consistency
  - Mature và reliable

### JWT

- **Authentication**: Stateless authentication
- **Lý do chọn**:
  - Stateless API enables horizontal scaling
  - No session storage needed
  - Standard và widely supported

### TypeScript 5.x

- **Language**: Type-safe JavaScript
- **Lý do chọn**:
  - Catch errors at compile time
  - Better IDE support
  - Shared types với frontend

## Frontend

### Next.js 16.x

- **Framework**: React framework
- **Lý do chọn**:
  - Server-side rendering (SSR)
  - Static site generation (SSG)
  - API routes
  - Excellent performance

### React 19.x

- **UI Library**: Component-based UI
- **Lý do chọn**:
  - Component reusability
  - Large ecosystem
  - Good performance

### TypeScript 5.x

- **Language**: Type-safe JavaScript
- **Lý do chọn**:
  - Shared types với backend
  - Type safety
  - Better developer experience

## Infrastructure

### Docker & Docker Compose

- **Containerization**: Container platform
- **Lý do chọn**:
  - Consistent environments
  - Easy deployment
  - Development và production parity

### Turborepo

- **Monorepo Tooling**: Build system
- **Lý do chọn**:
  - Fast builds với caching
  - Task orchestration
  - Remote caching support

### pnpm

- **Package Manager**: Fast, disk space efficient
- **Lý do chọn**:
  - Faster than npm/yarn
  - Disk space efficient
  - Strict dependency resolution

## Development Tools

### ESLint

- **Linting**: Code quality
- **Configuration**: Shared config trong `@repo/eslint-config`

### Prettier

- **Formatting**: Code formatting
- **Configuration**: Shared config trong `@repo/eslint-config`

### Husky

- **Git Hooks**: Pre-commit hooks
- **Usage**: Run lint và format trước khi commit

### TypeScript

- **Type Checking**: Static type checking
- **Configuration**: Shared config trong `@repo/typescript-config`

## Future Considerations

### Redis

- **Caching & Event Bus**: In-memory data store
- **Use cases**:
  - Cache layer
  - Event pub/sub
  - Session storage (nếu cần)

### WebSocket

- **Real-time**: Bidirectional communication
- **Use cases**:
  - Real-time order updates
  - Kitchen display updates
  - Live notifications

### Payment Gateway Integration

- **Payment Processing**: External payment providers
- **Use cases**:
  - Credit card processing
  - Mobile payments
  - Payment reconciliation

### Monitoring

- **Observability**: System monitoring
- **Tools**:
  - Prometheus (metrics)
  - Grafana (visualization)
  - ELK stack (logging)

### Logging

- **Logging**: Application logs
- **Tools**:
  - Winston/Pino (application logging)
  - ELK stack (log aggregation)
