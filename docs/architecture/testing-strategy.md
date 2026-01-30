# Testing Strategy

Chiến lược testing cho hệ thống Restaurant Operations System.

## Testing Pyramid

```
        /\
       /  \      E2E Tests (Few)
      /____\
     /      \    Integration Tests (Some)
    /________\
   /          \  Unit Tests (Many)
  /____________\
```

## Unit Tests

### Backend Unit Tests

- **Domain logic**: Test domain services và entities
- **Business rules**: Test business rules và validations
- **State machine**: Test order state transitions
- **Utilities**: Test utility functions

**Tools**: Jest

**Coverage target**: 80%+

### Frontend Unit Tests

- **Components**: Test React components
- **Hooks**: Test custom hooks
- **Utils**: Test utility functions

**Tools**: Jest, React Testing Library

**Coverage target**: 70%+

## Integration Tests

### API Integration Tests

- **Endpoints**: Test API endpoints end-to-end
- **Database**: Test với real database (test database)
- **Authentication**: Test authentication flow
- **Authorization**: Test permission checks

**Tools**: Jest, Supertest

**Coverage**: Critical paths

### Database Integration Tests

- **Repositories**: Test repository implementations
- **Transactions**: Test database transactions
- **Tenant isolation**: Test tenant isolation
- **Soft delete**: Test soft delete behavior

**Tools**: Jest, Prisma

## E2E Tests

### Critical User Flows

- **Order creation flow**: QR scan → Menu → Order creation
- **Order confirmation flow**: Order → Confirm → Kitchen → Ready → Complete
- **Payment flow**: Order → Payment → Settlement

**Tools**: Playwright (future)

**Coverage**: Critical user journeys

## Test Data Management

### Test Fixtures

- **Seed data**: Seed test data cho mỗi test
- **Cleanup**: Cleanup test data sau mỗi test
- **Isolation**: Mỗi test có isolated data

### Test Database

- **Separate database**: Test database riêng biệt
- **Migrations**: Run migrations trước tests
- **Reset**: Reset database giữa test suites

## Mocking Strategy

### External Services

- **Payment gateway**: Mock payment gateway responses
- **Email service**: Mock email sending
- **SMS service**: Mock SMS sending

### Database

- **Unit tests**: Mock repositories
- **Integration tests**: Use real database
- **E2E tests**: Use test database

## Test Organization

### Test Structure

```
tests/
├── unit/
│   ├── domain/
│   ├── services/
│   └── utils/
├── integration/
│   ├── api/
│   └── repositories/
└── e2e/
    └── flows/
```

### Naming Convention

- **Unit tests**: `{module}.spec.ts`
- **Integration tests**: `{module}.integration.spec.ts`
- **E2E tests**: `{flow}.e2e.spec.ts`

## CI/CD Testing

### Pre-commit

- **Linting**: ESLint
- **Formatting**: Prettier
- **Type checking**: TypeScript

### CI Pipeline

- **Unit tests**: Run unit tests
- **Integration tests**: Run integration tests
- **Coverage**: Check coverage thresholds
- **E2E tests**: Run E2E tests (nightly)

## Performance Testing

### Load Testing

- **API load**: Test API under load
- **Database load**: Test database queries under load
- **Concurrent users**: Test với concurrent users

**Tools**: k6, Artillery (future)

### Stress Testing

- **Peak load**: Test tại peak load
- **Failure scenarios**: Test failure scenarios
- **Recovery**: Test recovery từ failures

## Security Testing

### Authentication Testing

- **JWT validation**: Test JWT validation
- **Token expiration**: Test token expiration
- **Token revocation**: Test token revocation (future)

### Authorization Testing

- **Permission checks**: Test permission checks
- **Tenant isolation**: Test tenant isolation
- **Cross-tenant access**: Test cross-tenant access prevention

### Vulnerability Testing

- **SQL injection**: Test SQL injection prevention
- **XSS**: Test XSS prevention
- **CSRF**: Test CSRF protection
