# API Reference

Chi tiết các endpoints và request/response formats.

## Base URL

```
Development: http://localhost:8080
Production: https://api.restaurant.example.com
```

## Authentication

Tất cả endpoints (trừ public endpoints) yêu cầu JWT token:

```http
Authorization: Bearer <token>
```

## Endpoints

### Authentication

#### Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "tenantId": "uuid",
    "roles": ["waiter"]
  }
}
```

#### Logout

```http
POST /api/v1/auth/logout
Authorization: Bearer <token>
```

---

### Orders

#### Create Order

```http
POST /api/v1/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "tableId": "uuid",
  "items": [
    {
      "menuItemId": "uuid",
      "quantity": 2,
      "specialInstructions": "No onions"
    }
  ]
}
```

**Response:**

```json
{
  "id": "uuid",
  "tableId": "uuid",
  "status": "PENDING",
  "totalAmount": 150000,
  "items": [
    {
      "id": "uuid",
      "menuItemId": "uuid",
      "menuItemName": "Pho Bo",
      "quantity": 2,
      "unitPrice": 75000,
      "subtotal": 150000,
      "status": "PENDING"
    }
  ],
  "createdAt": "2026-01-31T10:00:00Z"
}
```

#### List Orders

```http
GET /api/v1/orders?status=CONFIRMED&page=1&limit=20
Authorization: Bearer <token>
```

**Query Parameters:**

- `status`: Filter by status (PENDING, CONFIRMED, PREPARING, READY, COMPLETED, PAID, CANCELLED)
- `tableId`: Filter by table
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "tableId": "uuid",
      "status": "CONFIRMED",
      "totalAmount": 150000,
      "createdAt": "2026-01-31T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

#### Confirm Order

```http
PATCH /api/v1/orders/{id}/confirm
Authorization: Bearer <token>
```

**Response:**

```json
{
  "id": "uuid",
  "status": "CONFIRMED",
  "confirmedAt": "2026-01-31T10:05:00Z"
}
```

#### Cancel Order

```http
PATCH /api/v1/orders/{id}/cancel
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Customer request"
}
```

---

### Menu Items

#### List Menu Items

```http
GET /api/v1/menu-items?categoryId=uuid&available=true
Authorization: Bearer <token>
```

**Query Parameters:**

- `categoryId`: Filter by category
- `available`: Filter by availability (true/false)

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Pho Bo",
      "description": "Beef noodle soup",
      "price": 75000,
      "categoryId": "uuid",
      "categoryName": "Main Dishes",
      "isAvailable": true,
      "imageUrl": "https://..."
    }
  ]
}
```

#### Toggle Availability

```http
PATCH /api/v1/menu-items/{id}/availability
Authorization: Bearer <token>
Content-Type: application/json

{
  "isAvailable": false
}
```

---

### Tables

#### List Tables

```http
GET /api/v1/tables
Authorization: Bearer <token>
```

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "number": "T01",
      "capacity": 4,
      "status": "AVAILABLE",
      "currentOrderId": null,
      "qrCode": "https://..."
    }
  ]
}
```

#### Get QR Code

```http
GET /api/v1/tables/{id}/qr-code
Authorization: Bearer <token>
```

**Response:**

```json
{
  "code": "uuid",
  "url": "https://restaurant.example.com/order?table=uuid&qr=uuid",
  "qrCodeImage": "data:image/png;base64,..."
}
```

---

### Kitchen

#### Kitchen Orders

```http
GET /api/v1/kitchen/orders?status=PREPARING
Authorization: Bearer <token>
```

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "tableNumber": "T01",
      "status": "PREPARING",
      "items": [
        {
          "id": "uuid",
          "menuItemName": "Pho Bo",
          "quantity": 2,
          "status": "PREPARING",
          "specialInstructions": "No onions"
        }
      ],
      "createdAt": "2026-01-31T10:00:00Z"
    }
  ]
}
```

#### Update Item Status

```http
PATCH /api/v1/orders/{orderId}/items/{itemId}/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "READY"
}
```

---

### Payment

#### Process Payment

```http
POST /api/v1/orders/{id}/pay
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 150000,
  "method": "CASH",
  "notes": "Customer paid"
}
```

**Response:**

```json
{
  "id": "uuid",
  "orderId": "uuid",
  "amount": 150000,
  "method": "CASH",
  "status": "COMPLETED",
  "processedAt": "2026-01-31T10:30:00Z"
}
```

---

## Error Responses

### Validation Error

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

### Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "timestamp": "2026-01-31T10:00:00Z",
  "path": "/api/v1/orders"
}
```

### Forbidden

```json
{
  "statusCode": 403,
  "message": "Forbidden: insufficient permissions",
  "timestamp": "2026-01-31T10:00:00Z",
  "path": "/api/v1/orders/{id}/confirm"
}
```

### Not Found

```json
{
  "statusCode": 404,
  "message": "Order not found",
  "timestamp": "2026-01-31T10:00:00Z",
  "path": "/api/v1/orders/{id}"
}
```

### Conflict

```json
{
  "statusCode": 409,
  "message": "Order already confirmed",
  "timestamp": "2026-01-31T10:00:00Z",
  "path": "/api/v1/orders/{id}/confirm"
}
```
