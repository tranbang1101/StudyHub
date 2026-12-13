# Kiến trúc hệ thống (SYSTEM ARCHITECTURE)

## 1. Ngăn xếp công nghệ đã chốt

- **Runtime:** Node.js LTS
- **Web Framework:** Express.js (CommonJS)
- **View Engine:** EJS + HTML5, CSS3, Vanilla JavaScript
- **Database:** SQLite với driver `better-sqlite3`
- **Session & Security:** `express-session`, `bcryptjs`, `dotenv`
- **Testing:** Vitest (Unit/Integration), Playwright (E2E)

## 2. Mô hình phân lớp ứng dụng

```text
HTTP Request
   │
   ▼
Express Routes (src/routes/)
   │
   ▼
Middlewares (Auth, Role Check, Validation, Error Handler)
   │
   ▼
Controllers (src/controllers/)
   │
   ▼
Services / Models (src/services/, src/models/)
   │
   ▼
SQLite via better-sqlite3 (src/database/connection.js)
```

## 3. Khởi tạo ứng dụng (`src/app.js`)

- `createApp({ config, db })`: Tạo Express app mà chưa bind cổng mạng, giúp Vitest có thể kiểm thử độc lập với database `:memory:` hoặc file tạm.
- `startServer()`: Khởi tạo SQLite qua `initializeDatabase(config.dbPath)`, gắn middleware, nạp route và lắng nghe cổng `PORT` khi chạy trực tiếp `node src/app.js`.
- Tắt header `x-powered-by`, thiết lập cookie session `httpOnly: true`, `sameSite: 'lax'`, `secure: config.isProduction`.
- Auth hiện tại: `src/controllers/authController.js` xử lý form và session rotation; `src/services/authService.js` chuẩn hóa email, validate, hash/verify mật khẩu và truy vấn người dùng; `src/middlewares/auth.js` nạp người dùng theo từng request, kiểm tra CSRF, đăng nhập và vai trò.
- Session chỉ giữ `userId` và token CSRF; trạng thái, role và tier được đọc lại từ SQLite ở mỗi request để phản ánh thay đổi quyền hoặc trạng thái tài khoản.
- Đăng ký công khai luôn gán role `learner` và tier `free`; role không được nhận từ form.
- Các thao tác ghi trên auth/profile dùng token đồng bộ CSRF so sánh hằng thời gian; đăng xuất chỉ nhận POST.
- Khôi phục mật khẩu chưa có vì dự án chưa cấu hình nhà cung cấp email.


## Phase 4 -- Learner Portal

- `src/routes/learner.js` mounts the authenticated learner area at `/portal`; `requireRole('learner')` protects every route and `verifyCsrfToken` protects state changes.
- `src/controllers/learnerPortalController.js` delegates portal operations to `src/services/learnerPortalService.js`. Reads and writes are scoped to the current user.
- Migration `002_learner_portal.js` adds courses, modules, lessons, materials, enrollments, lesson progress, saved library items, study groups, memberships and notifications.
- Seed `002_learner_demo_seed.js` supplies visibly illustrative courses and groups. Materials are metadata only and are not presented as downloadable files.


## Phase 5 -- Lecturer Portal

- `src/routes/lecturer.js` mounts `/lecturer` and applies the `lecturer` role guard to all workspace routes. Every write route also validates CSRF.
- `src/services/lecturerPortalService.js` scopes course, module, lesson, material and roster queries to `courses.lecturer_id`.
- Migration `003_lecturer_portal` adds lecturer ownership, `lessons.video_url` and `course_materials.resource_url`.
- Video and material URLs are optional and limited to http/https. No file upload or storage service is configured; the UI treats missing resources as unavailable.


## Phase 6 -- Admin Portal

- `src/routes/admin.js` protects `/admin` with the `admin` role and CSRF validation on writes.
- `src/services/adminPortalService.js` owns account access changes, global course publication, updates to existing settings and audit writes. Admins cannot alter their own role/status.
- Migration `004_admin_audit` stores an append-only application log; the UI exposes it as read-only.
- The settings view does not create AI quota defaults or accept new setting keys.

## Phase 1 -- Website and Portal host boundary

- A single Express process and SQLite database serve both configured origins. `PUBLIC_APP_URL` and `PORTAL_APP_URL` define the public and app hosts; the existing `APP_URL` remains a compatibility alias for the public origin.
- Host routing keeps public discovery on the Website and authenticated learning routes on the Portal. Unknown hosts are rejected in production and in the persistent local PM2 profile; unrecognized loopback hosts remain available to isolated tests and local development.
- Website-to-Portal authentication uses separate host-only cookies and a database-backed, hashed, one-use handoff token with a 60-second lifetime. Session families allow logout on either host to invalidate the paired sessions.
- The local persistent setup maps both `studyhub.local` and `studyhub.app.local` to loopback and runs only one StudyHub process.
- Cross-host production deployment requires HTTPS on both origins. Public course detail no longer performs enrollment or returns enrollment state, lesson content for enrolled users, or course resource URLs.
