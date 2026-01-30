# Deployment Strategy

Chiến lược deployment và CI/CD cho hệ thống Restaurant Operations System.

## Deployment Architecture

### Environments

- **Development**: Local development với Docker Compose
- **Staging**: Staging environment cho testing
- **Production**: Production environment

### Infrastructure

- **Containers**: Docker containers cho API và database
- **Orchestration**: Docker Compose (dev), Kubernetes (prod - future)
- **Database**: PostgreSQL với managed service (future)

## CI/CD Pipeline

### Pipeline Stages

1. **Build**: Build applications và packages
2. **Test**: Run unit tests và integration tests
3. **Lint**: Run linting và type checking
4. **Build Docker**: Build Docker images
5. **Deploy**: Deploy to staging/production

### GitHub Actions (Future)

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm run test
      - run: pnpm run lint
      - run: pnpm run type-check

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: pnpm run build
      - run: docker build -t api:latest .

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - run: docker push api:latest
      - run: kubectl apply -f k8s/
```

## Docker Deployment

### Docker Compose (Development)

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: restaurant_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data

  api:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - '8080:8080'
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/restaurant_db
    depends_on:
      - postgres
```

### Dockerfile

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install
COPY . .
RUN pnpm run build

FROM node:18-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/apps/api/package.json ./
EXPOSE 8080
CMD ["node", "dist/main.js"]
```

## Database Migrations

### Migration Strategy

- **Prisma Migrate**: Use Prisma Migrate cho migrations
- **Migration files**: Version-controlled migration files
- **Migration order**: Migrations run in order
- **Rollback**: Support rollback migrations

### Migration Process

1. **Create migration**: `pnpm prisma migrate dev --name {name}`
2. **Review migration**: Review migration SQL
3. **Apply migration**: Apply migration to database
4. **Generate client**: Generate Prisma client

### Production Migrations

- **Migration script**: Automated migration script
- **Backup**: Backup database trước migration
- **Rollback plan**: Plan for rollback nếu migration fails
- **Zero-downtime**: Zero-downtime migrations khi possible

## Environment Configuration

### Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/db

# API
API_PORT=8080
NODE_ENV=production

# JWT
JWT_SECRET=secret
JWT_EXPIRES_IN=15m

# Redis (future)
REDIS_URL=redis://host:6379
```

### Configuration Management

- **Environment files**: `.env` files cho mỗi environment
- **Secrets management**: Use secrets management service (future)
- **Configuration validation**: Validate configuration at startup

## Monitoring & Logging

### Application Logging

- **Structured logging**: JSON logs với Winston/Pino
- **Log levels**: ERROR, WARN, INFO, DEBUG
- **Log aggregation**: ELK stack (future)

### Application Monitoring

- **Health checks**: `/api/v1/health` endpoint
- **Metrics**: Prometheus metrics (future)
- **Alerting**: Alert on errors và performance issues (future)

### Database Monitoring

- **Query performance**: Monitor slow queries
- **Connection pool**: Monitor connection pool usage
- **Database size**: Monitor database size

## Rollback Strategy

### Rollback Process

1. **Identify issue**: Identify production issue
2. **Stop deployment**: Stop current deployment
3. **Rollback code**: Rollback to previous version
4. **Rollback database**: Rollback database migrations nếu needed
5. **Verify**: Verify system functionality

### Rollback Scenarios

- **Code rollback**: Rollback application code
- **Database rollback**: Rollback database migrations
- **Configuration rollback**: Rollback configuration changes

## Zero-Downtime Deployment

### Blue-Green Deployment (Future)

- **Two environments**: Blue và Green environments
- **Switch traffic**: Switch traffic between environments
- **Rollback**: Instant rollback bằng switching traffic

### Canary Deployment (Future)

- **Gradual rollout**: Deploy to small percentage of users
- **Monitor**: Monitor errors và performance
- **Full rollout**: Rollout to all users nếu no issues
