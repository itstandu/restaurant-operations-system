# Design Documentation

Tài liệu về thiết kế hệ thống theo DDD và các bounded contexts.

## Files

- [DDD Structure](./ddd-structure.md) - Cấu trúc DDD cho backend và frontend
- [Modules & Bounded Contexts](./modules-bounded-contexts.md) - Tổng quan các bounded contexts và modules
- [Core Concepts](./core-concepts.md) - Các khái niệm cốt lõi (Tenant, Order, QR)
- [Use Case & Sequence Diagrams](./diagrams.md) - Use case và sequence diagrams

## Bounded Contexts

- [IAM](./bounded-contexts/iam.md) - Identity & Access Management
- [Menu Management](./bounded-contexts/menu.md) - Menu và Category Management
- [Table & QR](./bounded-contexts/table-qr.md) - Table Management và QR Code
- [Order Management](./bounded-contexts/order.md) - Order Lifecycle và State Machine
- [Kitchen Workflow](./bounded-contexts/kitchen.md) - Kitchen Display và Workflow
- [Payment](./bounded-contexts/payment.md) - Payment Processing và Settlement
