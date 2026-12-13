# Chạy StudyHub thường trực trên Windows 11

Thiết lập này dành cho phát triển và kiểm thử **trên chính máy Windows**. Ứng dụng chỉ bind `127.0.0.1:80`; không mở cổng ra Internet, không thêm quy tắc Firewall và không dùng reverse proxy. Website và các trang Portal đã triển khai được phục vụ từ cùng một Express process và database hiện tại.

## Cài đặt một lần

1. Mở PowerShell trong thư mục dự án và chạy `npm.cmd install` nếu dependencies chưa được cài.
2. Nhấp phải `setup-studyhub-local.bat` → **Run as administrator**. Quyền admin chỉ dùng để thêm `127.0.0.1 studyhub.local` vào Windows hosts và đăng ký Scheduled Task.
3. Script kiểm tra port 80, cài/xác nhận Scheduled Task chạy khi tài khoản Windows đăng nhập, khởi động một PM2 process và gọi `/health`.
4. Mở [http://studyhub.local](http://studyhub.local).

Task Scheduler chạy PM2 **khi tài khoản Windows của bạn đăng nhập**. Sau khi đăng nhập, server không đợi VS Code, Codex hay terminal mở. Task dùng Interactive token để giữ quyền truy cập mạng cần cho OpenRouter; Windows password không được lưu. Windows không chạy server trước khi người dùng đăng nhập.

## Dùng hằng ngày

Nhấp đúp các file tại thư mục gốc dự án:

- `start-studyhub.bat` — chạy StudyHub; không tạo process thứ hai nếu đã chạy.
- `stop-studyhub.bat` — dừng và bỏ process khỏi danh sách PM2 sẽ khôi phục khi khởi động máy.
- `restart-studyhub.bat` — khởi động lại sau khi sửa backend hoặc `.env`.
- `status-studyhub.bat` — xem trạng thái PM2 và HTTP health qua domain.
- `logs-studyhub.bat` — xem log output/error/startup.
- `monitor-studyhub.bat` — mở PM2 monitor tương tác.

Log nằm trong `logs/`, PM2 state nằm trong `data/pm2/`; cả hai đều bị Git ignore. PM2 chạy một instance `fork`, không bật file watch, có backoff khi crash và giới hạn lần restart cho lỗi khởi động liên tục.

## Sửa code và watch mode

Persistent Local Server chạy không watch để giữ ổn định. Sau khi sửa EJS/CSS/JS tĩnh, refresh trình duyệt. Sau khi sửa backend hoặc `.env`, nhấp đúp `restart-studyhub.bat`.

Nếu cần `npm.cmd run dev` với nodemon:

1. Chạy `stop-studyhub.bat` trước để không có hai tiến trình ghi cùng SQLite.
2. Trong PowerShell đặt `$env:HOST='127.0.0.1'` và `$env:PORT='3000'`, rồi chạy `npm.cmd run dev`.
3. Dùng `http://127.0.0.1:3000` khi ở watch mode. Không dùng đồng thời port 80 persistent mode.
4. Dừng watch mode bằng `Ctrl+C`, rồi chạy `start-studyhub.bat` để quay lại server thường trực.

Hai chế độ dùng cùng cấu hình `.env` và database, vì vậy chỉ chạy **một chế độ tại một thời điểm**.

## Khởi động lại và phục hồi

- Task Scheduler gọi `pm2 resurrect` khi người dùng đăng nhập Windows; PM2 process được lưu bằng `pm2 save`.
- PM2 tự restart process bị crash với backoff tăng dần, tối đa 5 lần restart nhanh để lỗi cấu hình/port không tạo vòng lặp dồn dập.
- Nếu Windows được restart, Task Scheduler chạy sau khi bạn đăng nhập. Phiên này không thực hiện reboot Windows; hãy xác nhận sau lần khởi động lại máy thật.
- `HOST=127.0.0.1` khiến máy khác trong mạng không truy cập được. `studyhub.local` chỉ được phân giải trên máy đã thêm hosts entry.

## Xử lý lỗi

- **Không mở domain:** chạy `status-studyhub.bat`; xác nhận host entry bằng `ping studyhub.local` và health bằng `http://127.0.0.1/health`.
- **Port 80 đang dùng:** `status-studyhub.bat` xem PM2; nếu app khác giữ port, đóng app đó rồi chạy `restart-studyhub.bat`. Không khởi chạy một node server thủ công song song.
- **PM2 thiếu:** chạy `npm.cmd install` trong thư mục dự án.
- **Server không lên:** xem `logs-studyhub.bat` và kiểm tra cấu hình `.env` cục bộ. Không chép API key vào log hoặc gửi qua chat.
- **Task không chạy sau đăng nhập:** mở Task Scheduler → Task Scheduler Library → `StudyHub Persistent Local Server`, xem Last Run Result và tab History.
- **Không truy cập từ Internet/LAN:** đây là chủ đích vì tiến trình chỉ lắng nghe loopback.

PM2 được cài như development dependency; cài dependencies bằng `npm.cmd install`. Migration 011 tự áp dụng khi ứng dụng khởi động, chỉ thêm bảng phục vụ chuyển phiên và không xóa dữ liệu hiện có.

## Website và Portal trên hai host local

The persistent server uses one Express process and the same SQLite database for both local origins:

- Website: `http://studyhub.local`
- Portal: `http://studyhub.app.local`

After installing a version that includes the Portal host, run `setup-studyhub-local.bat` with **Run as administrator** once more. The installer updates the Windows hosts file for both names and keeps the existing single PM2 process. Then run `restart-studyhub.bat`; `status-studyhub.bat` checks the health endpoint through both names. Session cookies remain host-only; signing in on the Website hands the session to the Portal using a short-lived one-use token.
