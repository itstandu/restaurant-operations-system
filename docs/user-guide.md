# User Guide - Restaurant Operations System

Hướng dẫn sử dụng hệ thống Restaurant Operations System cho người dùng cuối.

## Mục lục

1. [Đăng nhập](#đăng-nhập)
2. [Dashboard](#dashboard)
3. [Quản lý Menu](#quản-lý-menu)
4. [Quản lý Bàn](#quản-lý-bàn)
5. [Quản lý Đơn hàng](#quản-lý-đơn-hàng)
6. [Kitchen Display](#kitchen-display)
7. [Thanh toán](#thanh-toán)
8. [Báo cáo & Phân tích](#báo-cáo--phân-tích)
9. [Quản lý Người dùng](#quản-lý-người-dùng)
10. [Cài đặt](#cài-đặt)

---

## Đăng nhập

### Cách đăng nhập

1. Truy cập trang đăng nhập của hệ thống
2. Nhập **Email** và **Mật khẩu**
3. Click nút **Đăng nhập**

### Quên mật khẩu

Liên hệ quản trị viên để reset mật khẩu.

### Đăng xuất

Click vào avatar ở góc trên bên phải → Chọn **Đăng xuất**

---

## Dashboard

Dashboard hiển thị tổng quan hoạt động của nhà hàng:

- **Đơn hàng hôm nay**: Số lượng đơn hàng được tạo trong ngày
- **Doanh thu hôm nay**: Tổng doanh thu từ các đơn hàng đã thanh toán
- **Đơn hàng đang xử lý**: Số đơn hàng đang ở trạng thái Pending, Confirmed, Preparing, Ready
- **Số món ăn**: Tổng số món ăn đang available

---

## Quản lý Menu

### Xem danh sách Category

1. Vào **Menu** → **Categories**
2. Danh sách categories hiển thị theo thứ tự display order
3. Có thể kéo thả để sắp xếp lại thứ tự

### Tạo Category mới

1. Click nút **Thêm Category**
2. Điền thông tin:
   - **Tên (Tiếng Việt)**: Tên category bằng tiếng Việt
   - **Tên (English)**: Tên category bằng tiếng Anh
   - **Mô tả** (tùy chọn)
3. Click **Lưu**

### Chỉnh sửa Category

1. Click vào category cần sửa
2. Sửa thông tin
3. Click **Lưu**

### Xóa Category

1. Click vào category cần xóa
2. Click **Xóa**
3. Xác nhận xóa

**Lưu ý**: Không thể xóa category nếu còn menu items thuộc category đó.

### Quản lý Menu Items

1. Vào **Menu** → **Menu Items**
2. Danh sách menu items hiển thị dạng bảng với các cột:
   - Tên món
   - Category
   - Giá
   - Trạng thái (Available/Unavailable)
   - Hành động

### Tạo Menu Item mới

1. Click nút **Thêm Món**
2. Điền thông tin:
   - **Tên món** (Tiếng Việt và English)
   - **Category**: Chọn category
   - **Giá**: Nhập giá tiền
   - **Mô tả** (tùy chọn)
   - **Hình ảnh URL** (tùy chọn)
   - **Trạng thái**: Available/Unavailable
3. Click **Lưu**

### Tìm kiếm & Lọc Menu Items

- Sử dụng ô **Tìm kiếm** để tìm theo tên món
- Lọc theo **Category** từ dropdown
- Lọc theo **Trạng thái** (Available/Unavailable)

### Bulk Actions

- Chọn nhiều menu items bằng checkbox
- Click **Enable Selected** hoặc **Disable Selected** để thay đổi trạng thái hàng loạt

---

## Quản lý Bàn

### Xem danh sách Bàn

1. Vào **Tables**
2. Danh sách bàn hiển thị dạng grid với:
   - Số bàn
   - Sức chứa
   - Trạng thái (Available/Occupied/Reserved)

### Tạo Bàn mới

1. Click nút **Thêm Bàn**
2. Điền thông tin:
   - **Số bàn**: Ví dụ "1", "2", "VIP-1"
   - **Sức chứa**: Số người tối đa
   - **Trạng thái**: Available/Occupied/Reserved
3. Click **Lưu**

### Tạo nhiều Bàn cùng lúc

1. Click **Tạo Hàng loạt**
2. Nhập:
   - **Số bàn bắt đầu**: Ví dụ "1"
   - **Số lượng**: Ví dụ "10"
   - **Sức chứa**: Sức chứa chung cho tất cả
3. Click **Tạo** → Sẽ tạo bàn từ số 1 đến số 10

### Quản lý QR Code

1. Click vào một bàn
2. Vào tab **QR Code**
3. Click **Tạo QR Code** (nếu chưa có)
4. Có thể:
   - **Xem trước** QR code
   - **Tải xuống** (PNG)
   - **In** QR code
   - **Tạo lại** QR code mới

**Lưu ý**: QR code được dùng để khách hàng quét và xem menu, đặt món.

---

## Quản lý Đơn hàng

### Xem danh sách Đơn hàng

1. Vào **Orders**
2. Danh sách đơn hàng hiển thị với các tab:
   - **Tất cả**: Tất cả đơn hàng
   - **Pending**: Đơn hàng chờ xác nhận
   - **Confirmed**: Đơn hàng đã xác nhận
   - **Preparing**: Đơn hàng đang chuẩn bị
   - **Ready**: Đơn hàng sẵn sàng phục vụ
   - **Completed**: Đơn hàng hoàn thành
   - **Paid**: Đơn hàng đã thanh toán
   - **Cancelled**: Đơn hàng đã hủy

### Tạo Đơn hàng mới

1. Click **Tạo Đơn hàng**
2. Chọn **Bàn** (hoặc để trống cho takeaway)
3. Nhập **Tên khách hàng** (tùy chọn)
4. Thêm món:
   - Chọn **Category**
   - Chọn **Món**
   - Nhập **Số lượng**
   - Click **Thêm vào đơn**
5. Xem tổng tiền ở bên phải
6. Click **Tạo Đơn hàng**

### Xem chi tiết Đơn hàng

1. Click vào một đơn hàng trong danh sách
2. Xem thông tin:
   - Thông tin đơn hàng (ID, bàn, khách hàng, tổng tiền)
   - Danh sách món đã đặt
   - Lịch sử trạng thái (timeline)
   - Các hành động có thể thực hiện

### Các hành động trên Đơn hàng

- **Xác nhận**: Chuyển từ Pending → Confirmed
- **Bắt đầu chuẩn bị**: Chuyển từ Confirmed → Preparing
- **Hoàn thành**: Chuyển sang Completed (khi tất cả món đã ready)
- **Thanh toán**: Chuyển sang Paid
- **Hủy**: Hủy đơn hàng (chỉ khi ở trạng thái Pending hoặc Confirmed)

### Lọc & Tìm kiếm Đơn hàng

- **Tìm kiếm**: Theo ID đơn hàng, số bàn, tên khách hàng
- **Lọc theo ngày**: Chọn khoảng thời gian từ calendar
- **Export CSV**: Tải danh sách đơn hàng dạng CSV

---

## Kitchen Display

### Xem Kitchen Display

1. Vào **Kitchen**
2. Màn hình hiển thị 3 cột:
   - **Confirmed**: Đơn hàng đã xác nhận, chờ bắt đầu chuẩn bị
   - **Preparing**: Đơn hàng đang được chuẩn bị
   - **Ready**: Món đã sẵn sàng, chờ phục vụ

### Cập nhật trạng thái Món

1. Tìm món trong đơn hàng
2. Click vào nút trạng thái:
   - **PENDING** → **PREPARING**: Bắt đầu chuẩn bị
   - **PREPARING** → **READY**: Món đã sẵn sàng
   - **READY** → **SERVED**: Món đã được phục vụ

### Kitchen Monitor

1. Vào **Kitchen** → **Monitor**
2. Xem thống kê:
   - Tổng số đơn hàng đang xử lý
   - Thời gian chờ trung bình
   - Tải trọng kitchen (load indicator)
   - Phân bổ trạng thái đơn hàng
   - Thống kê món ăn

**Lưu ý**: Kitchen Display tự động refresh mỗi 10 giây.

---

## Thanh toán

### Xử lý Thanh toán

1. Vào **Orders** → Click vào đơn hàng cần thanh toán
2. Click **Thanh toán** hoặc vào **Payment** tab
3. Xem thông tin:
   - Tổng tiền đơn hàng
   - Danh sách món đã đặt
   - Receipt preview

### Chọn phương thức thanh toán

- **Tiền mặt (Cash)**
- **Thẻ (Card)**
- **Chuyển khoản (Transfer)**

### Tính tiền thừa (cho Cash)

1. Chọn **Cash**
2. Nhập số tiền khách đưa
3. Hệ thống tự động tính tiền thừa

### Chia bill (Split Bill)

1. Click **Chia bill**
2. Chọn các món cần chia
3. Nhập số tiền cho từng phần
4. Xác nhận

### Xác nhận thanh toán

1. Kiểm tra lại thông tin
2. Click **Xác nhận thanh toán**
3. Receipt sẽ được hiển thị và có thể in

### Xem lịch sử Thanh toán

1. Vào **Payments**
2. Xem danh sách tất cả các giao dịch thanh toán
3. Lọc theo:
   - Phương thức thanh toán
   - Khoảng thời gian
   - Số tiền

---

## Báo cáo & Phân tích

### Xem Dashboard Báo cáo

1. Vào **Reports**
2. Xem các metrics:
   - Tổng doanh thu
   - Số đơn hàng
   - Giá trị đơn hàng trung bình
   - Breakdown theo phương thức thanh toán

### Xem Analytics Dashboard

1. Vào **Analytics**
2. Xem các biểu đồ và phân tích:
   - **Revenue Trend**: Xu hướng doanh thu theo thời gian
   - **Revenue by Category**: Doanh thu theo từng category
   - **Peak Hours**: Giờ cao điểm (heatmap)
   - **Top Customers**: Khách hàng hàng đầu
   - **Staff Performance**: Hiệu suất nhân viên
   - **Table Utilization**: Sử dụng bàn

### Export Reports

1. Trong **Analytics**, chọn period (Daily/Weekly/Monthly)
2. Click **Export CSV** hoặc **Export PDF**
3. File sẽ được tải xuống

### Xem System Monitoring

1. Vào **Monitoring** (chỉ Super Admin)
2. Xem:
   - Trạng thái hệ thống (API, Database)
   - Số người dùng đang hoạt động
   - Uptime
   - Memory usage
   - API metrics (request rate, response time, error rate)

### Xem Audit Logs

1. Vào **Audit Logs**
2. Xem lịch sử hoạt động:
   - Thời gian
   - Hành động (CREATE, UPDATE, DELETE, LOGIN, LOGOUT)
   - Resource (đối tượng bị thay đổi)
   - User thực hiện
   - IP Address
3. Lọc theo:
   - Action
   - Resource
   - Khoảng thời gian
   - Tìm kiếm

---

## Quản lý Người dùng

### Xem danh sách Người dùng

1. Vào **Users**
2. Danh sách hiển thị dạng grid với:
   - Tên
   - Email
   - Trạng thái (Active/Inactive)
   - Roles

### Tạo Người dùng mới

1. Click **Thêm User**
2. Điền thông tin:
   - **Email**
   - **Mật khẩu**
   - **Họ**
   - **Tên**
   - **Roles**: Chọn một hoặc nhiều roles
3. Click **Lưu**

### Chỉnh sửa Người dùng

1. Click vào user cần sửa
2. Sửa thông tin
3. Click **Lưu**

### Kích hoạt/Vô hiệu hóa User

1. Click vào user
2. Toggle switch **Active/Inactive**
3. User inactive sẽ không thể đăng nhập

### Quản lý Roles

1. Vào **Roles**
2. Xem danh sách roles với permissions
3. Click **Thêm Role** để tạo role mới
4. Chọn permissions từ permission matrix
5. **Lưu ý**: System roles (Admin, Manager, Waiter, Kitchen Staff, Cashier) không thể xóa hoặc sửa

---

## Cài đặt

### Cài đặt Tenant

1. Vào **Settings** → **Tenant**
2. Cập nhật:
   - **Tên nhà hàng** (Tiếng Việt và English)
   - **Timezone**: Múi giờ
   - **Currency**: Đơn vị tiền tệ
   - **Business Hours**: Giờ mở cửa/đóng cửa
3. Click **Lưu**

### Đổi ngôn ngữ

1. Click vào avatar → Chọn ngôn ngữ:
   - **Tiếng Việt**
   - **English**

### Cài đặt khác

- **Theme**: Dark/Light mode (tự động theo hệ thống)
- **Notifications**: Bật/tắt thông báo real-time

---

## Tips & Best Practices

### Quản lý Menu hiệu quả

- Sắp xếp categories theo thứ tự quan trọng
- Cập nhật availability của món ăn thường xuyên
- Thêm hình ảnh cho món ăn để thu hút khách hàng

### Xử lý đơn hàng

- Xác nhận đơn hàng ngay sau khi nhận được
- Cập nhật trạng thái món kịp thời trong Kitchen Display
- Hoàn thành đơn hàng sau khi tất cả món đã được phục vụ

### Thanh toán

- Kiểm tra lại tổng tiền trước khi xác nhận
- In receipt cho khách hàng
- Xử lý chia bill cẩn thận

### Báo cáo

- Xem Analytics hàng tuần để đánh giá hiệu suất
- Export reports để lưu trữ
- Sử dụng Peak Hours để lên lịch nhân viên

---

## Hỗ trợ

Nếu cần hỗ trợ, liên hệ:

- **Email**: support@restaurant-ops.com
- **Hotline**: 1900-xxxx
