# Reporting & Analytics - Medium Priority

## Tổng quan

Reporting & Analytics cung cấp reports và analytics cho nhà hàng.

**Timeline**: Sprint 7-8
**Status**: 🔴 Not Started

**Modules:**

- **Sales Reports Module** (1.1) - Sales reports
- **Analytics Dashboard Module** (1.2) - Analytics dashboard

---

## Sprint 7: Sales Reports

### Sales Reports Module (1.1)

**Status**: ⚪ Not Started
**Sprint**: 7
**Module**: Sales Reports Module

#### Yêu cầu tối thiểu

- [ ] Daily sales report
- [ ] Weekly sales report
- [ ] Monthly sales report
- [ ] Sales by category
- [ ] Sales by menu item
- [ ] Export reports (CSV, PDF)

#### APIs

- `GET /api/v1/reports/sales/daily` - Daily sales
- `GET /api/v1/reports/sales/weekly` - Weekly sales
- `GET /api/v1/reports/sales/monthly` - Monthly sales
- `GET /api/v1/reports/sales/by-category` - Sales by category
- `GET /api/v1/reports/sales/by-item` - Sales by menu item

#### Services

- SalesReportService

#### Repositories

- OrderRepository, PaymentRepository (read-only queries)

---

## Sprint 8: Analytics Dashboard

### Analytics Dashboard Module (1.2)

**Status**: ⚪ Not Started
**Sprint**: 8
**Module**: Analytics Dashboard Module

#### Yêu cầu tối thiểu

- [ ] Revenue trends
- [ ] Popular items
- [ ] Peak hours analysis
- [ ] Table utilization
- [ ] Staff performance metrics

#### APIs

- `GET /api/v1/analytics/revenue` - Revenue trends
- `GET /api/v1/analytics/popular-items` - Popular items
- `GET /api/v1/analytics/peak-hours` - Peak hours
- `GET /api/v1/analytics/table-utilization` - Table utilization

#### Services

- AnalyticsService

#### Infrastructure

- Read replicas cho reporting queries
- Caching cho analytics data
