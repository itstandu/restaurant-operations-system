# Use Case & Sequence Diagrams

## Use Case Diagram

### Tổng quan Use Cases

```mermaid
graph TB
    subgraph "Actors"
        SA[Super Admin]
        TA[Tenant Admin]
        MG[Manager]
        WT[Waiter]
        KS[Kitchen Staff]
        CS[Cashier]
        CU[Customer]
    end

    subgraph "Identity & Access Management"
        UC1[Manage Tenants]
        UC2[Manage Users]
        UC3[Login/Logout]
        UC4[Manage Roles]
        UC5[Manage Permissions]
    end

    subgraph "Menu Management"
        UC6[Manage Categories]
        UC7[Manage Menu Items]
        UC8[Toggle Item Availability]
    end

    subgraph "Table & QR Management"
        UC9[Manage Tables]
        UC10[Generate QR Codes]
        UC11[Scan QR Code]
    end

    subgraph "Order Management"
        UC12[Create Order]
        UC13[Confirm Order]
        UC14[Cancel Order]
        UC15[View Order History]
    end

    subgraph "Kitchen Workflow"
        UC16[View Kitchen Display]
        UC17[Update Item Status]
        UC18[Mark Items Ready]
    end

    subgraph "Payment"
        UC19[Process Payment]
        UC20[View Payment History]
    end

    %% Super Admin
    SA --> UC1
    SA --> UC2

    %% Tenant Admin
    TA --> UC2
    TA --> UC4
    TA --> UC5
    TA --> UC6
    TA --> UC7
    TA --> UC9
    TA --> UC10

    %% Manager
    MG --> UC7
    MG --> UC12
    MG --> UC13
    MG --> UC15

    %% Waiter
    WT --> UC12
    WT --> UC13
    WT --> UC14
    WT --> UC18

    %% Kitchen Staff
    KS --> UC16
    KS --> UC17

    %% Cashier
    CS --> UC19
    CS --> UC20

    %% Customer
    CU --> UC11
    CU --> UC12
    CU --> UC14
```

## Sequence Diagrams

### Order Creation Flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant F as Frontend
    participant API as API
    participant OS as OrderService
    participant MS as MenuService
    participant TS as TableService
    participant DB as Database

    C->>F: Scan QR Code
    F->>API: GET /api/v1/qr/{code}
    API->>TS: Resolve QR code
    TS->>DB: Get table by QR code
    TS-->>API: Table info
    API-->>F: Table & Menu data

    C->>F: Select items & create order
    F->>API: POST /api/v1/orders
    API->>OS: Create order
    OS->>MS: Validate menu items
    MS-->>OS: Menu items valid
    OS->>TS: Mark table occupied
    TS-->>OS: Table marked
    OS->>DB: Save order
    DB-->>OS: Order created
    OS-->>API: Order created
    API-->>F: Order response
    F-->>C: Order confirmation
```

### Order Confirmation & Kitchen Flow

```mermaid
sequenceDiagram
    participant W as Waiter
    participant API as API
    participant OS as OrderService
    participant KS as KitchenService
    participant DB as Database
    participant K as Kitchen Display

    W->>API: PATCH /api/v1/orders/{id}/confirm
    API->>OS: Confirm order
    OS->>DB: Update order status
    DB-->>OS: Order confirmed
    OS->>KS: Notify kitchen
    KS->>K: Display new order
    OS-->>API: Order confirmed
    API-->>W: Confirmation response

    Note over K: Kitchen staff sees order

    K->>API: PATCH /api/v1/orders/{id}/items/{itemId}/status
    API->>KS: Update item status
    KS->>DB: Update item status
    DB-->>KS: Status updated
    KS->>OS: Check if all items ready
    OS->>DB: Check order items
    DB-->>OS: All items ready
    OS->>DB: Update order status to READY
    KS-->>API: Item status updated
    API-->>K: Status updated

    Note over W: Waiter notified order ready
```

### Payment Flow

```mermaid
sequenceDiagram
    participant CS as Cashier
    participant API as API
    participant PS as PaymentService
    participant OS as OrderService
    participant DB as Database

    CS->>API: POST /api/v1/orders/{id}/pay
    API->>PS: Process payment
    PS->>OS: Validate order status
    OS-->>PS: Order COMPLETED
    PS->>DB: Create payment record
    DB-->>PS: Payment created
    PS->>OS: Mark order as PAID
    OS->>DB: Update order status
    DB-->>OS: Order updated
    PS-->>API: Payment processed
    API-->>CS: Payment confirmation
```
