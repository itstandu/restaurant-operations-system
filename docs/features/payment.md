# Payment & Settlement

Chi tiết tính năng thanh toán và settlement.

## Payment Processing

### Process Payment

- **Payment methods**: Cash, Card, Mobile Payment (future)
- **Payment amount**: Must match order total
- **Payment validation**: Validate order status (must be COMPLETED)
- **Payment confirmation**: Generate payment receipt

### Payment Methods

- **Cash**: Tiền mặt
- **Card**: Credit/Debit card (future)
- **Mobile Payment**: Mobile payment apps (future)

### Payment Status

- **PENDING**: Payment initiated
- **PROCESSING**: Payment processing
- **COMPLETED**: Payment successful
- **FAILED**: Payment failed
- **REFUNDED**: Payment refunded (future)

## Split Payment (Future)

### Multiple Payment Methods

- **Split payment**: Pay bằng nhiều methods
- **Partial payment**: Pay một phần (deposit)
- **Payment tracking**: Track từng payment method

## Settlement

### Daily Settlement

- **Generate settlement**: Generate settlement report daily
- **Reconciliation**: Reconcile payments với orders
- **Settlement export**: Export settlement data (CSV, PDF)

### Settlement Reports

- **Total revenue**: Total revenue trong ngày
- **Payment methods breakdown**: Revenue by payment method
- **Orders summary**: Total orders, completed orders
- **Discrepancies**: Identify payment discrepancies

## Payment History

### Payment Records

- **Payment list**: List tất cả payments
- **Payment details**: Chi tiết từng payment
- **Payment search**: Search payments by date, order, method

### Payment Analytics

- **Revenue trends**: Revenue trends over time
- **Payment method distribution**: Distribution of payment methods
- **Average payment**: Average payment amount

## Business Rules

1. **Payment only for COMPLETED orders**: Chỉ có thể pay orders với status COMPLETED
2. **Payment amount validation**: Payment amount phải match order total
3. **Payment immutability**: Payments không thể modify sau khi processed
4. **Settlement daily**: Generate settlement reports daily
5. **Payment reconciliation**: Reconcile payments với orders trong settlement
