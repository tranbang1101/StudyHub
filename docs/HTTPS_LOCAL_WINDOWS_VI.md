# HTTPS tin cậy cho StudyHub trên Windows

Sau khi cài đặt, Website dùng `https://studyhub.local` và Portal dùng `https://studyhub.app.local`. Caddy là Windows service riêng nhận cổng 80/443 trên loopback; PM2 chạy một Express process duy nhất tại `127.0.0.1:3000`. Caddy tự chuyển HTTP sang HTTPS. Không mở cổng 3000 hoặc 443 ra mạng.

## Cài đặt một lần

1. Đảm bảo PM2 và StudyHub hiện tại đang hoạt động, rồi đóng ứng dụng chiếm cổng 443 nếu có.
2. Nhấn phải `setup-studyhub-https.bat` trong thư mục dự án và chọn **Run as administrator**. Windows sẽ hỏi xác nhận UAC. Quyền Administrator cần để cài Local CA vào kho chứng chỉ Windows, cập nhật Hosts và đăng ký dịch vụ Caddy.
3. Chờ script tải mkcert và Caddy từ trang phân phối chính thức, cài CA tin cậy, tạo chứng chỉ cho cả hai hostname, cài Caddy thành service tự khởi động và chuyển PM2 sang cổng 3000.
4. Mở `https://studyhub.local`. Đăng nhập thử và kiểm tra trang Portal tại `https://studyhub.app.local`.

mkcert lưu CA và **private key của CA** trong hồ sơ Windows của người cài (`%LOCALAPPDATA%\mkcert`). Chứng chỉ/khóa máy chủ nằm trong `%ProgramData%\StudyHub\certs`; khóa máy chủ chỉ cho SYSTEM và Administrators đọc. Không chép các khóa vào source hoặc Git. Caddy service chạy dưới LocalSystem. Caddy và StudyHub tự khởi động riêng: Caddy lúc Windows khởi động; PM2 theo Scheduled Task hiện có khi người dùng đăng nhập Windows.

Script thực hiện các lệnh tương đương sau, dưới tài khoản Windows của bạn:

```powershell
mkcert -install
mkcert -cert-file "$env:ProgramData\StudyHub\certs\studyhub-local.pem" `
  -key-file "$env:ProgramData\StudyHub\certs\studyhub-local-key.pem" `
  studyhub.local studyhub.app.local localhost 127.0.0.1 ::1
```

`mkcert -install` tạo Local CA và cài chứng chỉ CA vào kho tin cậy Windows. Caddy được tải từ trang tải chính thức; file cấu hình được sinh tại `%ProgramData%\StudyHub\Caddyfile`, rồi `caddy validate` kiểm tra trước khi service được khởi động. Không cần cấu hình DNS công khai hoặc chứng chỉ mua ngoài.

## Dùng hằng ngày

- Mở `https://studyhub.local`; không cần mở VS Code hay terminal.
- `status-studyhub-https.bat`: trạng thái Caddy, health Website/Portal và cổng Express.
- `start-studyhub-https.bat`, `stop-studyhub-https.bat`, `restart-studyhub-https.bat`: điều khiển Caddy. Windows có thể yêu cầu quyền Administrator khi dừng hoặc khởi động lại service.
- Sau khi đổi backend hoặc `.env`, chạy `restart-studyhub.bat` để restart PM2. Sau khi sửa Caddyfile hoặc chứng chỉ, chạy `restart-studyhub-https.bat`.
- `logs-studyhub-https.bat` xem access log; lỗi khởi động service có thể xem trong Event Viewer → Windows Logs → System/Application.

Không chạy `npm run dev` cùng lúc với PM2 trên cổng 3000. `npm run dev` là Watch Mode; PM2 là Persistent Local Server. Dừng StudyHub PM2 trước khi dùng Watch Mode và dừng Watch Mode trước khi bật lại PM2.

## Kiểm tra TLS và mạng

- Mở trang bằng `https://` và xem biểu tượng bảo mật trong trình duyệt.
- `status-studyhub-https.bat` kiểm tra HTTPS cho hai hostname.
- Windows PowerShell: `Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 80,443,3000` — Caddy chỉ được bind `127.0.0.1:80`/`:443`, Express chỉ được bind `127.0.0.1:3000`.
- Cookie session có `Secure`, `HttpOnly`, `SameSite=Lax`. Express chỉ tin proxy loopback; Caddy ghi đè forwarded scheme từ kết nối thực tế.

## Nếu trình duyệt còn báo không an toàn

1. Kiểm tra `StudyHubCaddy` đang Running trong `services.msc` và xem health bằng `status-studyhub-https.bat`.
2. Đóng hoàn toàn trình duyệt rồi mở lại để nạp kho chứng chỉ mới.
3. Kiểm tra chứng chỉ có Subject Alternative Name `studyhub.local` và `studyhub.app.local`, còn hạn, và CA `mkcert` hiện trong Windows Certificate Manager → Trusted Root Certification Authorities (Current User hoặc Local Computer).
4. Nếu cài CA dưới một tài khoản Windows khác, chạy lại mkcert `-install` dưới chính tài khoản dùng trình duyệt, hoặc cài CA đúng cách vào Windows trust store. Không tắt kiểm tra chứng chỉ hay bảo mật trình duyệt.
5. Xem lỗi Caddy trong Event Viewer và access log tại `%ProgramData%\StudyHub\logs\access.log`.

Nếu PowerShell báo chứng chỉ không tin cậy trong khi trình duyệt tin cậy, thử kiểm tra lại bằng trình duyệt Windows và xác nhận CA được cài vào đúng Windows user store. Firefox có thể dùng kho chứng chỉ riêng tùy cấu hình.

## Gỡ cài đặt

1. Mở PowerShell **Run as administrator**, dừng rồi xóa service: `Stop-Service StudyHubCaddy; sc.exe delete StudyHubCaddy`.
2. Dừng StudyHub nếu muốn: `stop-studyhub.bat`.
3. Gỡ Local CA bằng mkcert dưới đúng tài khoản đã cài: `%ProgramData%\StudyHub\bin\mkcert.exe -uninstall`. Thao tác này gỡ CA cục bộ khỏi kho tin cậy; các trang dùng chứng chỉ do CA đó cấp sẽ không còn được tin.
4. Xóa `127.0.0.1 studyhub.local studyhub.app.local` khỏi file Hosts nếu không còn dùng tên miền local.
5. Xóa `%ProgramData%\StudyHub` nếu không còn cần binary, cấu hình, chứng chỉ và log. Không xóa `%LOCALAPPDATA%\mkcert` trước khi gỡ CA; thư mục này chứa private key CA.

## Tài liệu chính thức

- mkcert: https://github.com/FiloSottile/mkcert
- Caddy chạy như Windows service: https://caddyserver.com/docs/running
- Caddy reverse proxy: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
