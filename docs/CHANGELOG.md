# Nhật ký thay đổi (CHANGELOG)

## StudyHub sourced course content
- Replaced the two learner-course demo records with StudyHub-authored Vietnamese lessons and local HTML guides, citing research, Cornell Learning Strategies Center and OpenStax.
- Added 10 published multiple-choice questions per course, each with distinct options, varied correct-answer positions, topic, difficulty and explanation.
- Public Course Detail now links only materials attached to explicitly previewable lessons; no private/locked lesson resources are included.
- No schema migration was needed; seed `003_real_study_course_content` preserves existing course, lesson and material identities and enrollment references.
- Added four complementary public courses on time planning, Cornell notes, academic source evaluation, and exam preparation. Each course has six lessons, three linked materials, and 10 course-specific assessment questions.

## [0.9.0] - 2026-12-10 (Giai đoạn 8 — Hardening & Regression)
- Thay Express MemoryStore bằng SQLite session store; session hết hạn được bỏ qua và dọn định kỳ.
- Bắt buộc `SESSION_SECRET` ít nhất 32 ký tự trong production; giới hạn request body và thêm các security header cơ bản.
- Regression: Vitest 28/28 và Playwright 60/60 trên ba viewport.
- Cập nhật tiến độ module, README, kết quả kiểm thử và báo cáo thực tập.

## [0.8.0] - 2026-12-10 (Giai đoạn 7 — AI Workspace)
- Private AI workspace stores conversations and messages with owner-scoped access.
- Added an optional OpenAI-compatible Chat Completions adapter configured through `AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL`, and optional `AI_API_KEY` in local `.env`.
- Self-hosted provider setup remains pending; the composer stays disabled until endpoint and model are configured. No API key, model, quota, or price is included in the repository.


## [0.7.0] - 2026-12-11 (Phase 6 -- Admin Portal)

### Added
- Admin-only access controls for user roles and statuses, global course publication, existing system settings and read-only audit views.
- Migration `004_admin_audit` stores actor, action, target and structured change details.
- Guardrails prevent administrators from changing their own access; the last active admin is protected.
- AI settings explain that quotas are not configured instead of inserting unapproved limits.

### Changed
- `npm run test:e2e` and `npm run test:all` use a shared test server across viewport projects and stop it after the runner completes.

## [0.6.0] - 2026-12-11 (Phase 5 -- Lecturer Portal)

### Added
- Lecturer-only workspace with owned course drafts, publication controls, modules, lessons and enrolled learner rosters.
- Optional https/http video and material links; learner pages expose those links without claiming an upload exists.
- Migration `003_lecturer_portal` adds course ownership, lesson video URL and material resource URL fields.

### Changed
- Playwright starts its test server with exposed garbage collection so unreachable SQLite statement handles are finalized before database shutdown on Node 24.
- Course catalog regression now targets the explicit demo course even when persistent E2E data includes lecturer-created courses.

## [0.5.0] - 2026-12-10 (Phase 4 -- Learner Portal)

### Added
- Learner dashboard, course catalog and detail pages, enrollment, lesson completion and progress tracking.
- Personal resource library, study groups and notifications backed by SQLite and scoped to the current learner.
- Clearly labeled illustrative courses and groups; sample materials do not advertise unavailable downloads.
- Learner role guards and CSRF validation for portal write actions.

### Changed
- Server shutdown closes the HTTP listener and lets Node release the SQLite connection during process teardown, avoiding the native SQLite cleanup assertion seen under Playwright on Node 24.

## [0.4.0] - 2026-12-10 (Giai đoạn 3 — Authentication & RBAC)

### Added
- Đăng ký Learner, đăng nhập, đăng xuất và cập nhật hồ sơ cơ bản.
- Xác thực bcrypt, session ID rotation, CSRF token và middleware yêu cầu đăng nhập/vai trò.
- Trang EJS đăng ký, đăng nhập, hồ sơ và điều hướng trạng thái tài khoản.

### Security
- Gán role `learner` và tier `free` phía máy chủ; role không thể chọn từ form công khai.
- Không nhận diện email qua thông báo đăng nhập; từ chối tài khoản không active.
- Chưa bật khôi phục mật khẩu do chưa có nhà cung cấp email.

## [0.3.0] - 2026-12-10 (Giai đoạn 2 — Public Website)

### Added
- Trang chủ công khai gồm 13 section, giới thiệu các thành phần của hệ sinh thái StudyHub.
- Hai trang công khai `/about` và `/ai`.
- Controller cho nội dung website công khai và stylesheet responsive `public.css`.
- Dữ liệu gói Free/Premium không nêu giá hoặc hạn mức định lượng chưa được xác nhận.

### Changed
- Điều hướng public, mega menu, mobile drawer và footer được cập nhật để liên kết tới nội dung hiện có.
- Trang `/` chuyển từ trang xác minh hạ tầng sang trang giới thiệu sản phẩm; API health tiếp tục ở `/health` và `/api/health`.

## [0.2.0] - 2026-12-10 (Giai đoạn 1 – Design Foundation)

### Added
- Bộ font tự lưu trữ `Be Vietnam Pro` và `Inter` trong `public/assets/fonts/` cùng `public/assets/css/fonts.css`.
- Hệ thống Design Tokens (`public/assets/css/tokens.css`), Base & Accessibility Styles (`public/assets/css/base.css`), và Component Library (`public/assets/css/components.css`).
- Helper icon Lucide outline SVG (`src/utils/icons.js`) tích hợp vào `app.locals.icon`.
- Module điều khiển UI tương tác Vanilla JS (`public/assets/js/ui.js`): Modal, Dropdown/Mega Menu, Mobile Drawer, Toast, Tabs, Accordion, Portal Sidebar Collapse, Upload Preview & Validation.
- Hệ thống EJS partials dùng chung (`src/views/partials/head.ejs`, `header-public.ejs`, `footer-public.ejs`, `toast-region.ejs`, `empty-state.ejs`).
- Route `/design-system` (`src/controllers/designSystemController.js`, `src/views/public/design-system.ejs`) để kiểm chứng giao diện thành phần và responsive.
- Kiểm thử bổ sung: `tests/unit/icons.test.js`, `tests/unit/design-system.test.js`, `tests/e2e/design-system.spec.js`.

## [0.1.0] - 2026-12-10 (Giai đoạn 0 – Khởi tạo dự án)

### Added
- Cấu trúc thư mục chuẩn của dự án StudyHub (`src/`, `public/`, `data/`, `tests/`, `docs/`).
- Cấu hình `package.json`, `.gitignore`, `.env.example`, `src/config/env.js`.
- Hệ thống kết nối và migration SQLite tự động (`001_initial_schema.js`, `001_initial_seed.js`).
- Express server (`src/app.js`), route khởi tạo (`/`, `/health`, `/api/health`) và trang EJS kiểm chứng.
- Bộ kiểm thử Vitest & Playwright và bộ tài liệu dự án trong `docs/` + `README.md`.

## 2026-12-11

- Added WEB-04 Course Detail, WEB-05 Lecturer Directory and WEB-06 Lecturer Profile public pages.
- Added opt-in public lecturer profiles, expertise/skills/experience, learner follows and explicit lesson preview permissions (migration 008).
- Updated WEB-03 lecturer display/search to use only public opt-in names.
- Added unit and Playwright coverage for public course and lecturer flows.

- Added learner submission records for Lecturer upgrade requests; Admin approval is documented in the entry below.

## Admin lecturer upgrade approval

- Added Admin request list, detail, search, status filtering, sorting, pagination, approval confirmation and reason-required rejection.
- Added migration 010 for rejection reason and request list index. Decisions update request status, account role when approved, audit log and notification atomically.
- Added Admin approval unit and E2E coverage.

## 2026-12-13 — Authentication redirect and AI workspace recovery

- Post-authentication redirects now return to a safe same-origin URL and default to Home; protected destinations are checked against the signed-in role.
- Recovered the AI workspace through the existing OpenAI-compatible provider adapter, added a private status endpoint, admin-only connection test, user-level request limiting and retry support.
- Added local mock-provider E2E coverage and `docs/AI_SETUP_VI.md`. No API key or `.env` content was added to the repository.

## 2026-12-13 — Windows persistent local server

- Added PM2 single-instance configuration, restart backoff, loopback binding, local logs and Task Scheduler startup support.
- Added one-time local-domain setup and Start/Stop/Restart/Status/Logs/Monitor batch controls plus Vietnamese usage documentation.
- Runtime checks validated `/health`, PM2 recovery, and lifecycle controls. The elevated hosts/Scheduled Task setup remains for the project owner to run once from Windows Administrator.

## 2026-12-13 — Portal host foundation

- Added independent Website and Portal origin configuration, strict host routing for the persistent local server, and a one-use 60-second cross-host login handoff with host-only cookies and paired-session logout invalidation.
- Added migration 011 for session families and hashed handoff tokens; existing user, course, enrollment and learning records are preserved.
- Moved course participation entry points to the Portal and removed enrollment status, enrolled-only lesson links and course resource URLs from public course detail.
- Updated the local setup to map `studyhub.local` and `studyhub.app.local`; the administrator setup script must be rerun once for the added host.
- Verification: Vitest 56/56 passed; Playwright 102 passed and 3 skipped across three viewports.

## 2026-12-13 -- Free Assessment and AI Consultation

- Added safe migrations 012-013 for learner study profiles, course question bank, assessment attempts and recorded AI-consent timestamps.
- Added lecturer-owned question authoring/publishing and learner-facing free assessments with server-side grading and private result access.
- Gated new course enrollment on a submitted assessment; the Portal explains when a course has fewer than five real published questions.
- Added explicit AI data-sharing consent and provider-backed study consultation with published-catalog-only recommendations and retry states.
- Added isolated test-only assessment fixture data; production seeds remain unchanged.

## [Unreleased] - 2026-12-14 (Trusted local HTTPS)
- Prepared mkcert/Caddy setup for trusted local HTTPS on the Website and Portal names; the Caddy service and StudyHub PM2 process remain independently managed.
- Bound the persistent Express process to loopback port 3000, trusted only loopback proxy headers, and enabled secure session cookies for this HTTPS profile.
- Added Windows controls and a Vietnamese setup/troubleshooting guide. Vitest 63/63 and Playwright 102 passed/3 skipped; actual elevated installation and live browser verification are pending.
