# Non-functional Requirements

Yêu cầu phi chức năng về performance, security, scalability.

## Performance

### Response Time

- **API endpoints**: < 200ms cho 95% requests
- **Database queries**: < 100ms cho common queries
- **Page load**: < 2s cho admin frontend

### Throughput

- **Orders per second**: 100+ orders/second (peak)
- **Concurrent users**: 10,000+ concurrent users
- **API requests**: 1,000+ requests/second

### Scalability

- **Tenants**: Support 1,000+ tenants
- **Database size**: 100GB+ với proper archiving
- **Horizontal scaling**: API stateless, có thể scale horizontally

## Security

### Authentication

- **JWT tokens**: 15-minute expiration (future: refresh tokens)
- **Password hashing**: bcrypt với cost factor 12
- **Rate limiting**: 100 requests/minute per IP

### Authorization

- **Permission checks**: On every endpoint
- **Tenant isolation**: Enforced at database query level
- **Super Admin access**: Requires explicit tenant selection

### Data Protection

- **HTTPS only**: TLS 1.3
- **Sensitive data**: Never logged (passwords, payment info)
- **SQL injection**: Prevented via Prisma (parameterized queries)
- **XSS prevention**: Input sanitization

### API Security

- **CORS**: Configured for known origins only
- **Rate limiting**: Per IP (100 requests/minute)
- **Request size limits**: 10MB max

## Scalability

### Horizontal Scaling

- **API**: Stateless NestJS app, có thể scale to N instances
- **Database**: Single PostgreSQL instance, read replicas cho scaling reads
- **Load balancer**: Round-robin hoặc least-connections

### Vertical Scaling

- **Database**: Có thể scale to 64GB RAM, 16 CPU cores
- **API**: Có thể scale to 8GB RAM, 4 CPU cores per instance

### Limits

- **Tenants**: 1,000+ tenants supported
- **Concurrent users**: 10,000+ concurrent users
- **Orders per second**: 100+ orders/second (peak)
- **Database size**: 100GB+ (với proper archiving)

### Bottlenecks

- **Database write capacity**: Mitigated by read replicas cho reporting
- **WebSocket connections**: Future: Redis pub/sub cho horizontal scaling

## Availability

### Uptime

- **Target**: 99.9% uptime (8.76 hours downtime/year)
- **Monitoring**: Health check endpoints
- **Alerting**: Automated alerts cho critical issues

### Disaster Recovery

- **Backup**: Daily database backups
- **Recovery time**: < 4 hours
- **Recovery point**: < 1 hour data loss

## Consistency

### Strong Consistency (CP)

- **Order creation**: Must be consistent (cannot lose orders)
- **Payment processing**: Must be consistent (cannot double-charge)
- **Role/permission changes**: Eventually consistent acceptable (cache invalidation)

### Eventual Consistency (AP)

- **Menu availability updates**: Eventually consistent (cache refresh)
- **Real-time order status**: Eventually consistent (WebSocket updates may be delayed)

### Partition Tolerance

- **Network partitions**: System designed to handle network partitions
- **Database replication**: For high availability
- **API instances**: Can operate independently (stateless)

## Maintainability

### Code Quality

- **TypeScript**: Type safety across codebase
- **Linting**: ESLint với shared config
- **Formatting**: Prettier với shared config
- **Testing**: Unit tests và integration tests (future)

### Documentation

- **Architecture docs**: Comprehensive architecture documentation
- **API docs**: API design và reference
- **Code comments**: Inline comments cho complex logic

### Monitoring

- **Logging**: Structured logging (future: Winston/Pino)
- **Metrics**: Application metrics (future: Prometheus)
- **Tracing**: Distributed tracing (future: OpenTelemetry)
