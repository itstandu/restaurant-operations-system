# Deployment Guide

## Prerequisites

- Docker & Docker Compose
- Node.js 20+ / pnpm 10+
- PostgreSQL 16
- Redis 7

## Environment Variables

Copy `.env.production.example` to `.env.production` and configure:

```env
NODE_ENV=production
PORT=8080

# Database
DATABASE_URL=postgresql://user:password@postgres:5432/restaurant_ops

# Auth
JWT_SECRET=<generate-a-strong-secret>
JWT_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

# Admin UI
ADMIN_URL=https://admin.yourdomain.com
CORS_ORIGINS=https://admin.yourdomain.com

# Monitoring (optional)
OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318
```

## Docker Deployment

### Production Stack

```bash
# Build and start all services
docker compose -f docker-compose.prod.yml up -d --build

# Check status
docker compose -f docker-compose.prod.yml ps
```

Services included:

- **API** (NestJS) - port 8080
- **Admin** (Next.js) - port 3333
- **PostgreSQL** primary + replica
- **PgBouncer** - connection pooling
- **Redis** - caching/sessions
- **Nginx** - reverse proxy, SSL, rate limiting

### Monitoring Stack (Optional)

```bash
docker compose -f docker-compose.monitoring.yml up -d
```

Services:

- **Prometheus** - metrics collection (port 9090)
- **Grafana** - dashboards (port 3000, admin/admin)
- **Loki + Promtail** - log aggregation
- **Jaeger** - distributed tracing (port 16686)
- **OpenTelemetry Collector** - telemetry pipeline

## Kubernetes Deployment

Manifests are in `infrastructure/kubernetes/`. The repository does not ship an
active Kubernetes Secret. Provision `api-secrets` and `postgres-secrets` in the
`restaurant-system` namespace using your secret manager, or use the local
manifest below.

1. Create the namespace and make a local copy of the example:

   ```bash
   kubectl apply -f infrastructure/kubernetes/namespace.yaml
   (umask 077; cp -n infrastructure/kubernetes/secrets.yaml.example infrastructure/kubernetes-secrets.local.yaml)
   ```

2. Fill every empty `stringData` entry in the local file with values from your
   deployment. Use separate JWT signing secrets, match the database connection
   URLs to your PostgreSQL credentials, and use the intended replication and
   Redis credentials. Kubernetes accepts plaintext in `stringData`; base64 is
   not encryption. Keep the populated file out of Git. For an existing cluster,
   manage changes through the system that owns its Secrets; do not overwrite
   live credentials with the example.

3. Apply the populated file explicitly, then deploy and verify the workloads:

   ```bash
   kubectl apply -f infrastructure/kubernetes-secrets.local.yaml
   kubectl apply -f infrastructure/kubernetes/
   kubectl get pods,svc -n restaurant-system
   ```

If a secret manager already provisions these Secrets, skip applying the local file.

Key components:

- API Deployment with HPA (2-10 replicas)
- Admin Deployment with HPA (2-8 replicas)
- PostgreSQL StatefulSet (primary + replica)
- Redis Deployment
- PgBouncer Deployment
- Nginx Ingress
- NetworkPolicies + RBAC

## Database Migrations

```bash
# Run migrations
pnpm --filter api prisma migrate deploy

# Generate Prisma client
pnpm --filter api prisma generate
```

## Build from Source

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Start API
pnpm --filter api start:prod

# Start Admin
pnpm --filter admin start
```

## API Documentation

In development mode, Swagger docs are available at:

```
http://localhost:8080/docs
```

## Health Checks

- API: `GET /health`
- Metrics: `GET /metrics` (Prometheus format)

## SSL/TLS

For production, configure SSL in Nginx (`infrastructure/nginx/nginx.conf`) or use a cloud load balancer with SSL termination.

## Scaling Considerations

1. **Database**: Use read replicas for analytics queries
2. **API**: Scale horizontally behind load balancer
3. **Admin**: CDN for static assets (Cloudflare config in `infrastructure/cloudflare/`)
4. **Connection pooling**: PgBouncer in transaction mode (max 100 connections)
5. **Cache**: Redis for session storage and frequently accessed data
