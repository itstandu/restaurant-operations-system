# API Design

Thiết kế REST API, endpoints, và error handling.

## REST Conventions

### Resource Naming

- Plural nouns: `/api/v1/orders`, `/api/v1/menu-items`
- Nested resources: `/api/v1/orders/{orderId}/items`
- No verbs in URLs (use HTTP methods)

### HTTP Methods

- `GET`: Read resource(s)
- `POST`: Create resource
- `PATCH`: Partial update
- `PUT`: Full replacement (rarely used)
- `DELETE`: Soft delete

### Status Codes

- `200 OK`: Successful GET, PATCH, DELETE
- `201 Created`: Successful POST
- `204 No Content`: Successful DELETE (no body)
- `400 Bad Request`: Validation errors
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Valid token but insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: State conflict (e.g., order already confirmed)
- `422 Unprocessable Entity`: Business rule violation
- `500 Internal Server Error`: Server error

## Error Response Format

**Standard error structure:**

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Email must be a valid email address"
    }
  ],
  "timestamp": "2026-01-31T10:00:00Z",
  "path": "/api/v1/users"
}
```

**Error types:**

- **Validation errors**: Field-level errors với `errors` array
- **Business logic errors**: Single `message` describing the issue
- **Authentication errors**: `401` với message "Unauthorized"
- **Authorization errors**: `403` với message "Forbidden: insufficient permissions"

## Validation Strategy

**Layers:**

1. **DTO validation**: Class-validator decorators trên DTOs
2. **Business logic validation**: Service layer checks business rules
3. **Database constraints**: Foreign keys, unique constraints, check constraints

**Validation rules:**

- Email format validation
- Required fields
- String length limits
- Numeric ranges (price > 0)
- Enum values (order status)

**Error handling:**

- Validation errors return `400` với detailed field errors
- Business rule violations return `422` với descriptive message
- Database constraint violations caught và converted to user-friendly errors

## Idempotency Handling

**Idempotent operations:**

- `GET`: Always idempotent
- `PATCH`: Idempotent (applying same patch twice has same effect)
- `DELETE`: Idempotent (deleting already-deleted resource returns success)

**Non-idempotent operations:**

- `POST`: Not idempotent (creates new resource each time)

**Idempotency for POST (future):**

- Client sends `Idempotency-Key` header
- Server stores key → response mapping
- Duplicate requests return cached response
- Key expires after 24 hours

## Versioning Approach

**Current: No versioning (MVP)**

- API changes are breaking changes
- All clients must update simultaneously

**Future: URL versioning**

- `/api/v1/orders`, `/api/v2/orders`
- Maintain multiple versions during migration period
- Deprecate old versions after migration window

**Alternative considered: Header versioning**

- Rejected: Less discoverable, harder to test
- URL versioning is explicit và clear

## Authentication

**JWT-based authentication:**

- Token trong `Authorization: Bearer <token>` header
- Token chứa `userId`, `tenantId`, `roles`, `permissions`
- Token expiration: 15 minutes (future: refresh tokens)

**Super Admin:**

- Token với `tenantId: null`
- Requires explicit `?tenantId=xxx` query parameter cho tenant-scoped endpoints

## Rate Limiting

**Per IP:**

- 100 requests/minute per IP
- 429 Too Many Requests khi exceed

**Per User (future):**

- Rate limiting per user/tenant
- Configurable limits per tenant tier

## Pagination

**Default:**

- Page size: 20
- Max page size: 100
- Query params: `?page=1&limit=20`

**Response format:**

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```
