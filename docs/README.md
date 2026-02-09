# Restaurant Operations System

Hệ thống quản lý vận hành nhà hàng đa tenant với đặt món qua QR code

## Tổng quan

Restaurant Operations System là nền tảng SaaS đa tenant được thiết kế để số hóa vận hành nhà hàng thông qua đặt món qua QR code. Hệ thống cho phép nhà hàng quản lý menu, bàn, đơn hàng, nhân viên và khách hàng đặt món trực tiếp qua QR code tại bàn.

## Vấn đề giải quyết

- **Phân tán công cụ**: Nhà hàng dùng nhiều công cụ khác nhau (POS, Excel, Zalo) không tích hợp
- **Đặt món thủ công**: Khách phải gọi nhân viên, nhân viên ghi chép thủ công dễ sai sót
- **Thiếu real-time**: Bếp không biết đơn mới, nhân viên không biết món đã sẵn
- **Quản lý menu phức tạp**: Thay đổi giá, món phải cập nhật nhiều nơi
- **Thiếu phân quyền**: Không kiểm soát được ai làm gì, không có audit trail
- **Multi-tenant**: Nhiều nhà hàng dùng chung hệ thống nhưng dữ liệu phải tách biệt

## Mục tiêu hệ thống

- ✅ Đặt món qua QR code tại bàn, không cần nhân viên
- ✅ Real-time order tracking từ đặt món đến phục vụ
- ✅ Quản lý menu tập trung, thay đổi có hiệu lực ngay
- ✅ Phân quyền rõ ràng theo vai trò (Admin, Waiter, Kitchen, Cashier)
- ✅ Multi-tenant isolation hoàn toàn
- ✅ Audit trail đầy đủ cho mọi thao tác

## Đối tượng sử dụng

| Actor             | Mô tả                                       |
| ----------------- | ------------------------------------------- |
| **Super Admin**   | Quản lý platform, tạo tenant mới            |
| **Tenant Admin**  | Quản lý nhà hàng của mình (user, menu, bàn) |
| **Manager**       | Quản lý ca làm, xem báo cáo                 |
| **Waiter**        | Xác nhận đơn, cập nhật trạng thái phục vụ   |
| **Kitchen Staff** | Xem đơn, cập nhật trạng thái chế biến       |
| **Cashier**       | Thanh toán đơn                              |
| **Customer**      | Quét QR, đặt món, theo dõi đơn              |

## Core Concepts

### Tenant

Mỗi nhà hàng là một tenant độc lập:

- Dữ liệu hoàn toàn tách biệt
- Quản lý user, role, menu riêng
- Cấu hình riêng (timezone, currency, business hours)

### Order State Machine

Đơn hàng đi qua các trạng thái:

- `PENDING` → `CONFIRMED` → `PREPARING` → `READY` → `COMPLETED` → `PAID`
- Có thể `CANCELLED` từ `PENDING` hoặc `CONFIRMED`

### QR-based Ordering

- Mỗi bàn có QR code duy nhất
- Khách quét QR → Mở menu → Đặt món → Tự động tạo đơn
- Đơn hiển thị real-time cho nhân viên và bếp

## Tech Stack

### Backend

- **NestJS 11.x** - RESTful API framework
- **Prisma 7.x** - ORM cho PostgreSQL
- **PostgreSQL 16** - Database chính
- **TypeScript 5.x** - Type safety

### Frontend

- **Next.js 16.x** - React framework
- **React 19.x** - UI library
- **TypeScript 5.x** - Type safety

### Infrastructure

- **Docker & Docker Compose** - Containerization
- **Turborepo** - Monorepo tooling
- **pnpm** - Package manager

## Cấu trúc tài liệu

### Architecture

- [Kiến trúc hệ thống](./architecture/system-architecture.md)
- [Tech Stack](./architecture/tech-stack.md)
- [Multi-tenant Design](./architecture/multi-tenant.md)
- [Database Schema](./architecture/database-schema.md)
- [Testing Strategy](./architecture/testing-strategy.md)
- [Deployment](./architecture/deployment.md)

### Design

- [DDD Structure](./design/ddd-structure.md)
- [Modules & Bounded Contexts](./design/modules-bounded-contexts.md)
- [Core Concepts](./design/core-concepts.md)
- [Use Case & Sequence Diagrams](./design/diagrams.md)
- [Bounded Contexts](./design/bounded-contexts/)
  - [IAM](./design/bounded-contexts/iam.md)
  - [Menu Management](./design/bounded-contexts/menu.md)
  - [Table & QR](./design/bounded-contexts/table-qr.md)
  - [Order Management](./design/bounded-contexts/order.md)
  - [Kitchen Workflow](./design/bounded-contexts/kitchen.md)
  - [Payment](./design/bounded-contexts/payment.md)

### Features

- [Tổng quan tính năng](./features/features.md)
- [Core Platform](./features/core-platform.md)
- [Role & Permission](./features/role-permission.md)
- [Menu Management](./features/menu.md)
- [Order Management](./features/order.md)
- [Kitchen Workflow](./features/kitchen.md)
- [Payment & Settlement](./features/payment.md)

### API

- [Thiết kế API](./api/api-design.md)
- [API Reference](./api/api-reference.md) - Chi tiết các endpoints và request/response

### Requirements

- [Yêu cầu chức năng](./requirements/functional-requirements.md)
- [Yêu cầu phi chức năng](./requirements/non-functional-requirements.md)

### Roadmap

- [Development Phases & Timeline](./roadmap/development-phases.md) - **Lộ trình phát triển từ đầu đến hoàn thiện**
- [Progress Tracking](./roadmap/progress.md) - **Theo dõi tiến độ phát triển** ⭐
- [Todo List](./roadmap/todo.md) - Danh sách tổng hợp tất cả tasks
  - [Critical](./roadmap/critical/) - MVP features
  - [High](./roadmap/high/) - Production-ready features
  - [Medium](./roadmap/medium/) - Advanced features
  - [Low](./roadmap/low/) - Nice-to-have features

### Guides

- [User Guide](./user-guide.md) - **Hướng dẫn sử dụng hệ thống cho người dùng cuối**
- [Deployment Guide](./deployment-guide.md) - **Hướng dẫn triển khai lên production**
- [Developer Onboarding Guide](./developer-onboarding.md) - **Hướng dẫn cho developers mới**
- [Infrastructure Setup](./infrastructure/) - **Cấu hình infrastructure**
  - [Read Replicas Setup](./infrastructure/read-replicas-setup.md) - Setup PostgreSQL read replicas
