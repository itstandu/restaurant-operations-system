# Mobile App for Customers - Low Priority

## Tổng quan

Mobile App cho phép customers đặt món và theo dõi orders từ mobile app.

**Timeline**: Future
**Status**: 🔴 Not Started

**Modules:**

- **Mobile API Module** (1.1) - Mobile-specific APIs
- **Push Notifications Module** (1.2) - Push notifications cho mobile

---

## Future: Mobile App

### Mobile API Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: Future
**Module**: Mobile API Module

#### Yêu cầu tối thiểu

- [ ] Public menu API (không cần auth)
- [ ] Order creation API (public với table context)
- [ ] Order tracking API (public với order token)
- [ ] Customer account (optional)

#### APIs

- `GET /api/v1/public/menu` - Public menu (no auth)
- `POST /api/v1/public/orders` - Create order (no auth, với table context)
- `GET /api/v1/public/orders/{token}` - Track order (no auth, với token)

#### Services

- PublicOrderService

#### Business Rules

- Public APIs không require authentication
- Orders created từ mobile app link với table qua QR code
- Order tracking sử dụng token thay vì authentication

---

### Push Notifications Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: Future
**Module**: Push Notifications Module

#### Yêu cầu tối thiểu

- [ ] Push notification service integration (FCM, APNS)
- [ ] Order status notifications
- [ ] Order ready notifications
- [ ] Customer opt-in/opt-out

#### Services

- PushNotificationService

#### Events Consumed

- `OrderStatusChanged` (from Order) - Send notifications
- `OrderReady` (from Order) - Send ready notification
