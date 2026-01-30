# Roadmap Documentation

Roadmap phát triển tính năng theo mức độ ưu tiên.

## Development Phases

📋 **[Development Phases & Timeline](./development-phases.md)** - Lộ trình phát triển từ đầu đến hoàn thiện với timeline chi tiết

**Quick Overview:**

- **Phase 1-2**: Foundation (Sprint 1-4) - Infrastructure, IAM, Menu, Table & QR
- **Phase 3-4**: Core Features (Sprint 5-8) - Order Management, Kitchen, Payment → **MVP Complete**
- **Phase 5**: Production Ready (Sprint 9-10) - Real-time, Security, Performance
- **Phase 6-7**: Advanced Features (Sprint 11-14) - Custom Roles, Reporting, Scale

**Timeline:**

- **MVP**: 16 tuần (~4 tháng)
- **Full System**: 28 tuần (~7 tháng)

## Priority Levels

- [Critical](./critical/) - Tính năng quan trọng nhất, phải có trong MVP
- [High](./high/) - Tính năng quan trọng, ưu tiên cao sau MVP
- [Medium](./medium/) - Tính năng hữu ích, phát triển sau
- [Low](./low/) - Tính năng nice-to-have, phát triển khi có thời gian

## Files

- [Development Phases](./development-phases.md) - **Lộ trình phát triển chi tiết với timeline**
- [Progress Tracking](./progress.md) - **Theo dõi tiến độ phát triển** ⭐
- [Todo List](./todo.md) - Danh sách tổng hợp tất cả tasks

## Critical Priority

- [Order Management](./critical/order.md) - Order creation, state machine, lifecycle
- [IAM](./critical/iam.md) - Authentication, authorization, user management
- [Menu Management](./critical/menu.md) - Category và menu item management
- [Table & QR](./critical/table-qr.md) - Table management và QR code generation
- [Kitchen Workflow](./critical/kitchen.md) - Kitchen display và order item status

## High Priority

- [Payment Processing](./high/payment.md) - Payment processing và settlement
- [Real-time Updates](./high/realtime.md) - WebSocket support cho real-time updates

## Medium Priority

- [Custom Roles & Permissions](./medium/custom-roles.md) - Custom roles và advanced permissions
- [Reporting & Analytics](./medium/reporting.md) - Sales reports và analytics dashboard
- [Promotions & Discounts](./medium/promotions.md) - Promotion management và discount application
- [Infrastructure Improvements](./medium/infrastructure.md) - Caching, monitoring, logging

## Low Priority

- [Multi-Location Support](./low/multi-location.md) - Support nhiều locations cho một tenant
- [Mobile App for Customers](./low/mobile-app.md) - Mobile app và push notifications
- [Customer Loyalty Program](./low/customer-loyalty.md) - Customer accounts và loyalty points
