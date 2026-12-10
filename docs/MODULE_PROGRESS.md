# Tiến độ các Module (MODULE PROGRESS)

| Giai đoạn | Hạng mục | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| **Giai đoạn 0** | Khởi tạo dự án & Hạ tầng | **Hoàn thành (chờ xác nhận)** | Node.js, npm, Git, Express, EJS, SQLite, Vitest, Playwright, tài liệu nền |
| Giai đoạn 1 | Design Foundation | Chưa bắt đầu | Chờ xác nhận chuyển sang Giai đoạn 1 |
| Giai đoạn 2 | Public Website (WEB-01, WEB-02, WEB-07) | Chưa bắt đầu | - |
| Giai đoạn 3 | Authentication & RBAC | Chưa bắt đầu | - |
| Giai đoạn 4 | Learner Portal | Chưa bắt đầu | - |
| Giai đoạn 5 | Lecturer Portal | Chưa bắt đầu | - |
| Giai đoạn 6 | Admin Portal | Chưa bắt đầu | - |
| Giai đoạn 7 | AI Workspace & Tích hợp nâng cao | Chưa bắt đầu | - |
| Giai đoạn 8 | Hoàn thiện, bảo mật & Báo cáo | Chưa bắt đầu | - |

## Chi tiết Giai đoạn 0

- [x] Kiểm tra Node.js (`v24.21.0`), npm (`11.19.0`), Git (`2.56.1.windows.2`)
- [x] Kiểm tra GitHub repository (`origin/main` ở commit `7cedbaa`, chỉ có `README.md`)
- [x] Tạo cấu trúc thư mục theo chuẩn kiến trúc dự án
- [x] Khởi tạo `package.json` và cài đặt Express, EJS, better-sqlite3, express-session, bcryptjs, dotenv, nodemon, Vitest, Playwright
- [x] Cấu hình `.env.example`, `.env` (local), `.gitignore`
- [x] Xây dựng module cấu hình `src/config/env.js` và kết nối SQLite tự động khởi tạo tại `data/studyhub.db`
- [x] Thiết lập migration `001_initial_schema.js` và seed `001_initial_seed.js`
- [x] Cấu hình Vitest và viết unit/integration tests
- [x] Cấu hình Playwright, cài đặt Chromium và viết E2E smoke tests cho Desktop/Tablet/Mobile
- [x] Tạo bộ tài liệu dự án ban đầu trong `docs/` và hoàn thiện `README.md`
