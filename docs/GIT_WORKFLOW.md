# Quy trình làm việc với Git & GitHub (GIT WORKFLOW)

## 1. Thông tin Repository

- **GitHub:** `https://github.com/tranbang1101/StudyHub`
- **Remote:** `https://github.com/tranbang1101/StudyHub.git`

## 2. Chiến lược nhánh (Branch Strategy)

- `main`: Phiên bản ổn định. Tuyệt đối không push trực tiếp hoặc force push.
- `develop`: Nhánh tích hợp chính.
- `feature/<tên-tính-năng>`: Phát triển tính năng mới, tách từ `develop`.
- `fix/<tên-lỗi>`: Sửa lỗi, tách từ `develop`.

## 3. Quy ước Commit

Sử dụng tiền tố rõ ràng:

- `feat:` Tính năng mới
- `fix:` Sửa lỗi
- `ui:` Giao diện / CSS / EJS
- `test:` Thêm hoặc cập nhật kiểm thử
- `docs:` Tài liệu
- `refactor:` Tái cấu trúc mã nguồn
- `chore:` Cấu hình, công cụ, bảo trì

## 4. Quy trình Pull Request

Mỗi Pull Request vào `develop` cần ghi rõ:
1. Mục tiêu thay đổi
2. Nội dung thay đổi và file/module bị ảnh hưởng
3. Ảnh chụp giao diện (nếu có thay đổi UI)
4. Kết quả chạy Vitest (`npm test`)
5. Kết quả chạy Playwright (`npm run test:e2e`)
6. Thay đổi database / migration (nếu có)
7. Các lỗi hoặc giới hạn còn tồn tại

## 5. An toàn dữ liệu & Bảo mật Git

- Không commit `.env`, API key, mật khẩu hoặc file SQLite cá nhân (`data/*.db`).
- Commit đầy đủ `migrations/`, `seeds/` và tài liệu để cả hai thành viên tái tạo được môi trường giống nhau.
- Luôn kiểm tra `git status` và nhận xác nhận trước khi push/merge.
