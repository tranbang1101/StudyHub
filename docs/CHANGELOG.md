# Nhật ký thay đổi (CHANGELOG)

## [0.1.0] - 2026-12-10 (Giai đoạn 0 – Khởi tạo dự án)

### Added
- Cấu trúc thư mục chuẩn của dự án StudyHub (`src/`, `public/`, `data/`, `tests/`, `docs/`).
- Cấu hình `package.json` với Express, EJS, better-sqlite3, express-session, bcryptjs, dotenv, nodemon, Vitest, Playwright.
- File `.gitignore` loại trừ `node_modules/`, `.env`, `data/*.db*`, logs, uploads và báo cáo test.
- File `.env.example` và cấu hình `src/config/env.js`.
- Hệ thống kết nối và migration SQLite tự động (`src/database/connection.js`, `migrator.js`, `init.js`, `001_initial_schema.js`, `001_initial_seed.js`).
- Express server (`src/app.js`), route khởi tạo (`/`, `/health`, `/api/health`), controller kiểm chứng dữ liệu thực từ SQLite và trang EJS mẫu + xử lý lỗi 404/500.
- Bộ kiểm thử Vitest (`tests/unit/`) và Playwright (`tests/e2e/`) cho 3 viewport (Desktop `1440×900`, Tablet `768×1024`, Mobile `390×844`).
- Bộ tài liệu dự án trong `docs/` và `README.md` hoàn chỉnh.
