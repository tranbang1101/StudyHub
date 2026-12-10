# Tiến độ các Module (MODULE PROGRESS)

| Giai đoạn | Hạng mục | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| **Giai đoạn 0** | Khởi tạo dự án & hạ tầng | **Hoàn thành (đã push `develop`)** | Express, EJS, SQLite, môi trường và tài liệu nền |
| **Giai đoạn 1** | Design Foundation | **Hoàn thành (đã push `develop`)** | Tokens, font cục bộ, component library, UI interactions, `/design-system` |
| **Giai đoạn 2** | Public Website (WEB-01, WEB-02, WEB-07) | **Hoàn thành trên `feature/phase-2-public-website`** | Home có 13 section; About Us, StudyHub AI; 14 unit/integration và 24 E2E pass |
| **Giai đoạn 3** | Authentication & RBAC | **Hoàn thành trên `feature/phase-3-auth-rbac`** | Đăng ký, đăng nhập/đăng xuất, hồ sơ, session, CSRF và kiểm tra vai trò phía server |
| **Phase 4** | Learner Portal | **Complete on `feature/phase-4-learner-portal`** | Dashboard, course enrollment and lessons, progress, sample materials and library, study groups, notifications; 19 unit tests and 42 E2E tests pass |
| **Phase 5** | Lecturer Portal | **Complete on `feature/phase-5-lecturer-portal`** | Course ownership, drafts/publication, modules, lessons, video/resource URLs and enrolled learner roster; 20 unit tests and 48 E2E tests pass |
| **Phase 6** | Admin Portal | **Complete on `feature/phase-6-admin-portal`** | Account access, course publication, existing settings and append-only audit views; 21 unit tests and 54 E2E tests pass |
| Giai đoạn 7 | AI Workspace & tích hợp nâng cao | Chưa bắt đầu | - |
| Giai đoạn 8 | Hoàn thiện, bảo mật & báo cáo | Chưa bắt đầu | - |

## Giai đoạn 2 — Public Website

- [x] Thay trang xác minh hệ thống `/` bằng trang giới thiệu StudyHub gồm 13 section.
- [x] Tạo trang giới thiệu `/about`.
- [x] Tạo trang giới thiệu StudyHub AI `/ai`.
- [x] Cập nhật điều hướng desktop, mega menu, mobile drawer và footer.
- [x] Thêm stylesheet riêng cho các trang công khai, responsive theo breakpoint hiện có.
- [x] Ghi rõ dữ liệu giao diện minh họa; không đặt giá, số lượt AI hoặc chu kỳ reset chưa xác nhận.
- [x] Vitest: 5 files, 14/14 tests pass.
- [x] E2E: 24 test cases đã báo `ok` trên Desktop, Tablet, Mobile (bao gồm public website và design system).
- [x] Toàn bộ suite thoát với mã 0 sau khi dừng web server test bị sót ở cổng `3100`.
- [ ] Rà soát hiển thị và điều hướng trên Desktop, Tablet, Mobile.

## Giai đoạn 3 — Authentication & RBAC (đang triển khai)

- [x] Đăng ký Learner với email chuẩn hóa, mật khẩu bcrypt, vai trò Learner và gói Free mặc định.
- [x] Đăng nhập bằng thông báo lỗi chung, từ chối tài khoản inactive/suspended và xoay session ID khi xác thực.
- [x] Đăng xuất qua POST có CSRF; cookie session giữ `httpOnly`, `sameSite=lax` và `secure` trong production.
- [x] Xem/cập nhật họ tên và giới thiệu; email và vai trò chỉ đọc.
- [x] Middleware tải trạng thái tài khoản từ DB, yêu cầu đăng nhập và kiểm tra vai trò phía máy chủ.
- [x] Vitest: 6 files, 18/18 pass; Playwright: 33/33 pass trên ba viewport.
- [x] Sửa shutdown để đóng server/SQLite trước khi tiến trình thoát tự nhiên.
- [x] Hồi quy toàn bộ Giai đoạn 1–3 thành công.
- [ ] Khôi phục mật khẩu: chưa triển khai vì chưa có cấu hình dịch vụ gửi email.

## Phase 4 -- Learner Portal

- [x] Added database-backed learner dashboard, published course catalog, enrollment, lesson completion and progress.
- [x] Added a personal resource library, study groups and learner notifications with user-scoped writes.
- [x] Marked seeded course and group content as illustrative; resource records do not claim to provide downloadable files.
- [x] Protected portal routes by the learner role and CSRF tokens on state-changing requests.
- [x] Full regression: Vitest 19/19 and Playwright 42/42 across desktop, tablet and mobile.

## Phase 5 -- Lecturer Portal

- [x] Added lecturer-only course ownership and dashboard counts.
- [x] Added draft creation, course publication, module and lesson authoring, and secure http/https video and resource links.
- [x] Added course learner rosters with lesson progress and surfaced lecturer-provided links in learner pages.
- [x] Added role guards and CSRF validation to every lecturer write route.
- [x] Full regression: Vitest 20/20 and Playwright 48/48 across desktop, tablet and mobile.
- [x] Applied migration `003_lecturer_portal`; seeded public demo courses remain unowned and unchanged.

## Phase 6 -- Admin Portal

- [x] Added admin-only account role and status management; public registration still assigns Learner only.
- [x] Prevented self-access changes and protected at least one active administrator.
- [x] Added global course publication controls and updates to existing system settings.
- [x] Added append-only audit entries for user access, course publication and setting changes.
- [x] Left AI quotas unconfigured until limits are approved.
- [x] Full regression: Vitest 21/21 and Playwright 54/54 across desktop, tablet and mobile.
- [x] Applied migration `004_admin_audit`.
