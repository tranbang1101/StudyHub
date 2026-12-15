# Tiến độ các Module (MODULE PROGRESS)

| Giai đoạn | Hạng mục | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| **Giai đoạn 0** | Khởi tạo dự án & hạ tầng | **Hoàn thành (đã push `develop`)** | Express, EJS, SQLite, môi trường và tài liệu nền |
| **Giai đoạn 1** | Design Foundation | **Hoàn thành (đã push `develop`)** | Tokens, font cục bộ, component library, UI interactions, `/design-system` |
| **Giai đoạn 2** | Public Website (WEB-01, WEB-02, WEB-03, WEB-07) | **Hoàn thành WEB-01, WEB-02, WEB-03, WEB-07 trên `feature/phase-8-hardening`** | Home có 14 section sau prototype khóa học nổi bật; About Us, StudyHub AI; Course Discovery có tìm kiếm/lọc/sắp xếp/phân trang backend; 35 unit và 78 E2E pass trước đợt redesign |
| **Giai đoạn 3** | Authentication & RBAC | **Hoàn thành trên `feature/phase-3-auth-rbac`** | Đăng ký, đăng nhập/đăng xuất, hồ sơ, session, CSRF và kiểm tra vai trò phía server |
| **Phase 4** | Learner Portal | **Complete on `feature/phase-4-learner-portal`** | Dashboard, course enrollment and lessons, progress, sample materials and library, study groups, notifications; 19 unit tests and 42 E2E tests pass |
| **Phase 5** | Lecturer Portal | **Complete on `feature/phase-5-lecturer-portal`** | Course ownership, drafts/publication, modules, lessons, video/resource URLs and enrolled learner roster; 20 unit tests and 48 E2E tests pass |
| **Phase 6** | Admin Portal | **Complete on `feature/phase-6-admin-portal`** | Account access, course publication, existing settings and append-only audit views; 21 unit tests and 54 E2E tests pass |
| Giai đoạn 7 | AI Workspace & tích hợp nâng cao | Hoàn thành trên `feature/phase-7-ai-workspace` (`1553c52`) | Hội thoại riêng theo chủ sở hữu; adapter OpenAI-compatible; chưa cấu hình endpoint/model/key; 25 unit và 60 E2E pass trước Phase 8 |
| Giai đoạn 8 | Hoàn thiện, bảo mật & báo cáo | Hoàn thành trên `feature/phase-8-hardening` | SQLite session store, production secret validation, request limits, browser security headers; 28 unit/integration và 60 E2E pass |

## Giai đoạn 2 — Public Website

- [x] Thay trang xác minh hệ thống `/` bằng trang giới thiệu StudyHub; prototype redesign thêm section khóa học DB-backed, hiện có 14 section.
- [x] Tạo trang giới thiệu `/about`.
- [x] Tạo trang giới thiệu StudyHub AI `/ai`.
- [x] Cập nhật điều hướng desktop, mega menu, mobile drawer và footer.
- [x] Thêm stylesheet riêng cho các trang công khai, responsive theo breakpoint hiện có.
- [x] Ghi rõ dữ liệu giao diện minh họa; không đặt giá, số lượt AI hoặc chu kỳ reset chưa xác nhận.
- [x] Vitest: 5 files, 14/14 tests pass.
- [x] E2E: 24 test cases đã báo `ok` trên Desktop, Tablet, Mobile (bao gồm public website và design system).
- [x] Toàn bộ suite thoát với mã 0 sau khi dừng web server test bị sót ở cổng `3100`.
- [ ] Rà soát hiển thị và điều hướng trên Desktop, Tablet, Mobile.

### WEB-03 — Course Discovery

- [x] Added `/courses` with database-backed published-course search across title, description, category and instructor; allow-listed backend sorting, category filter and SQL pagination.
- [x] Added shared Grid/List course card, URL-persisted filters, pagination, mobile filter bottom sheet, and Loading/Empty/Error states.
- [x] Added safe migration `007_course_categories`; categorized the two existing sample courses without altering publication or existing learner progress.
- [x] Kept ratings, enrollment totals, duration and cover-image claims out of the UI because no real data fields exist.
- [x] Ran full regression: Vitest 35/35 and Playwright 78/78 across Desktop, Tablet and Mobile; WEB-03 includes URL refresh and Back/Forward checks.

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

## Giai đoạn 7 — AI Workspace

- [x] Tạo hội thoại và lưu tin nhắn riêng theo tài khoản; kiểm tra quyền sở hữu ở truy vấn đọc/ghi.
- [x] Bổ sung adapter Chat Completions tương thích OpenAI; dùng `AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` tùy chọn và `AI_TIMEOUT_MS`.
- [x] Giữ chức năng gửi bị khóa nếu thiếu cấu hình; không khai báo hạn mức, giá hay model mặc định.
- [x] Kiểm thử quyền riêng tư, cấu trúc request, lỗi provider đã được làm sạch; E2E xác nhận đăng nhập và trạng thái chưa cấu hình.
- [x] Vitest 25/25 và Playwright 60/60 qua ba viewport trước khi bắt đầu Phase 8.

## Giai đoạn 8 — Hoàn thiện, bảo mật & báo cáo

- [x] Thay Express MemoryStore bằng SQLite session store có hạn dùng và dọn session hết hạn định kỳ theo lượt ghi.
- [x] Bắt buộc `SESSION_SECRET` dài ít nhất 32 ký tự ở production; giới hạn body parser và thêm header bảo mật cơ bản.
- [x] Regression cuối cùng: Vitest 28/28 và Playwright 60/60 qua Desktop, Tablet, Mobile.
- [x] Cập nhật README, testing notes, changelog và báo cáo tiến độ dựa trên mã nguồn hiện có.

## WEB-04–06 — Public course and lecturer pages

- [x] WEB-04 public course details, curriculum, explicitly permitted previews, learner enrollment and continuation, locked resources, related courses, and empty reviews state.
- [x] WEB-05 lecturer directory with backend search/filter/sort/pagination, Grid/List, and responsive filters.
- [x] WEB-06 public opt-in profiles with biography, expertise/skills, public experience, published courses, related lecturer links, Follow/Unfollow, and Share/Copy.
- [x] Public lecturer names are sourced only from opted-in profiles; account email and private names are not returned.
- [x] Added safe migrations 008_public_lecturers_and_previews and 009_lecturer_upgrade_requests; existing profiles and lessons remain private/locked by default.
- [x] Learners can create one pending lecturer-upgrade request; role remains Learner until Admin approval. Lecturer profile editing remains unavailable.
- [ ] Reviews, ratings, outcomes, requirements, audience, course durations, and achievements are not represented because no source data/schema exists; pages show empty states or omit them.
- Verification: Vitest 39/39; Playwright 87/87 including WEB-04–06 at desktop, tablet and mobile.

## UI/UX redesign prototype — 2026-12-15

- [x] Added scoped visual prototype styles/tokens and refreshed Home, Course Discovery, Course Detail and Learner Dashboard.
- [x] Home featured courses come from the existing Published/Public discovery service; course rating/enrollment claims remain omitted. AI conversation preview and generated course covers are labeled as illustrative.
- [x] Added one locally stored, credited Unsplash education image; no third-party runtime image request.
- [x] Added Playwright laptop project at 1024×768, scoped to redesign checks; desktop/tablet/mobile checks cover the same sample pages.
- [x] Full regression after drawer focus changes: Vitest 66/66; Playwright 141 passed, 3 expected AI-configuration skips, 0 failed. Focused accessibility/responsive E2E: 18/18 across Desktop, Tablet, Laptop and Mobile; modal focus loop passed separately on mobile after its update. Details: `docs/TESTING.md`.
- [x] Redesigned all seven Public Website pages in the current roadmap sample: Home, About, Course Discovery, Course Detail, Lecturer Directory, Lecturer Profile and StudyHub AI Introduction.
- [x] Applied the portal visual layer to all existing Learner views: Dashboard, course catalog/detail, lesson, assessment/result, library, groups and notifications.
- [x] Added shared visual layers and responsive route checks for existing Lecturer/Admin views.
- [x] Added keyboard focus trapping and return focus for mobile navigation drawers and modals; checked accessible names/alt, skip-link focus and reduced motion.
- [ ] Full WCAG 2.2 AA audit, screenshot comparison, and Portal-specific interaction polish remain; full product redesign is not complete.

## Admin Portal — Lecturer upgrade approval

- [x] Reused lecturer_upgrade_requests and added Migration 010 only for rejection_reason and status/date indexing.
- [x] Added Admin-only request search, status filters, newest/oldest sorting, SQL pagination and details.
- [x] Approve/Reject uses a transaction for request status, user role, audit log and notification; rejected accounts remain Learners and may submit again.
- [x] Rejection requires a bounded reason; processed requests cannot be processed again.
- [x] Verification: Vitest 44/44; full Playwright 96/96 across Desktop, Tablet and Mobile.

## Authentication redirects and StudyHub AI recovery

- [x] Post-login and post-registration now return to a validated same-origin destination, defaulting to Home; role-restricted Portal destinations are checked against the authenticated role.
- [x] AI workspace uses the existing OpenAI-compatible adapter with configuration status, admin-only connection test, timeouts, safe provider errors, retry, and per-user request limiting.
- [x] AI conversation history remains private to its owner; retry reuses the latest unanswered prompt rather than inserting a duplicate.
- [x] Added a Vietnamese setup guide at `docs/AI_SETUP_VI.md`; `.env` remains local and was not modified.
- [ ] Live provider credentials and account quotas must be supplied and verified by the project owner; automated E2E uses an isolated local mock provider.

## Phase 1 -- Separate Website and Portal foundations

- [x] Added independent `PUBLIC_APP_URL` and `PORTAL_APP_URL` configuration and production HTTPS/origin validation.
- [x] Added hostname routing for the Website and Portal while preserving loopback-based test compatibility.
- [x] Added one-use, 60-second Website-to-Portal authentication handoff, host-only session cookies, and linked session-family logout invalidation.
- [x] Added the second local hosts entry and Portal health check to the Windows setup/control scripts.
- [x] Removed public course enrollment handling and private enrollment/resource delivery from WEB-04; course participation links now open the Portal.
- [x] Free Assessment and AI Consultation flow added in Phase 2; AI Classroom remains planned for a later phase.

## Phase 2 -- Assessment and recommendation foundation

- [x] Added learner learning goals, current knowledge, experience, interests, weekly study time and challenges, with server-side validation and private account scoping.
- [x] Added lecturer-owned multiple-choice question authoring, draft/publish controls, four distinct answer options, topic and difficulty fields. Each assessment is capped at 50 questions; only explicitly authored course questions are available.
- [x] Seeded six transparently StudyHub-authored public courses with actual local HTML study guides, linked scholarly/university/open-textbook references, and 10 published course-specific assessment questions apiece. Four added courses cover time planning, Cornell notes, source evaluation, and exam preparation. These are sourced learning materials, not university-certified courses or externally authored handouts.
- [x] Learner assessment only shows published questions; server grades submitted answers and stores owner-scoped result snapshots and explanations.
- [x] Enrollment now requires a completed assessment for that published course; the backend enforces this even for direct POST requests.
- [x] Added explicit consent before assessment/profile context is sent to the configured AI provider. Recommendations are filtered to currently published courses; malformed or unavailable AI responses produce a retry state without fabricated advice.
- [ ] Other courses still need their own real curriculum, materials and lecturer-authored questions. The six StudyHub-authored courses do not represent an externally accredited instructor offering.
- [ ] Course comparison, multiple assessment types, detailed weakness analytics and a full assessment history page remain future work.

## Local HTTPS reverse proxy

- [x] Added a Windows setup path using mkcert plus Caddy for the Website and Portal local hostnames; certificate and CA private keys stay outside the repository.
- [x] Prepared PM2 for one Express process on `127.0.0.1:3000`, HTTPS origins, loopback-only proxy trust and Secure session cookies.
- [x] Added Windows service controls, HTTPS health checks and the Vietnamese installation guide in `docs/HTTPS_LOCAL_WINDOWS_VI.md`.
- [x] `npm.cmd run test:all`: Vitest **63/63 passed**; Playwright **102 passed, 3 skipped** (the existing unconfigured-AI cases).
- [ ] Machine-level installation and live browser certificate/authentication checks require an elevated Windows session. They are not complete until run and verified.

## Lecturer access governance

- Lecturer upgrade requests now keep a submission-time snapshot of expertise, short bio, education, experience, portfolio/CV/certificate links, and a proposed course description for admin review.
- Rejected applications have a seven-day resubmission cooldown. Reference links must use HTTPS; existing requests remain readable with empty snapshot fields.
- Admin access changes require a reason, append an audit record, notify the affected user, and revoke all active session families so old role permissions do not remain active.
- Lecturer Portal now has a notifications page; suspended/inactive users see an explicit explanation after entering the correct password.
- Admin can directly grant Lecturer to an existing account through User Access. Admin can also create a seven-day, single-use invitation link for an unregistered person; StudyHub does not send email, so Admin shares the link manually.
