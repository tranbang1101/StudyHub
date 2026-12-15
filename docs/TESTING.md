# Tài liệu Kiểm thử (TESTING)

## 1. Công cụ kiểm thử

- **Unit & Integration Testing:** Vitest (`vitest.config.js`), thư mục `tests/unit/`, sử dụng SQLite `:memory:` hoặc thư mục tạm của hệ điều hành (không đụng tới `data/studyhub.db`).
- **End-to-End Testing:** Playwright (`playwright.config.js`), thư mục `tests/e2e/`, sử dụng database test tách biệt `data/studyhub.e2e.db` trên cổng `3100` và kiểm thử trên 3 viewport:
  - Desktop: `1440×900` (`desktop-chromium`)
  - Tablet: `768×1024` (`tablet-chromium`)
  - Mobile: `390×844` (`mobile-chromium`)

## 2. Cách chạy kiểm thử

```bash
# Chạy Unit Test (Vitest)
npm test

# Chạy E2E Test (Playwright)
npm run test:e2e

# Chạy E2E với giao diện Playwright UI
npm run test:e2e:ui

# Chạy toàn bộ Unit + E2E Test
npm run test:all
```

*(Lưu ý trên Windows PowerShell: nếu Execution Policy chặn `npm.ps1`, dùng `npm.cmd test`, `npm.cmd run test:e2e`, `npm.cmd run test:all`).*

## Regression cuối cùng — Giai đoạn 8 (2026-12-10)

- `npm.cmd run test:all` hoàn tất với mã thoát 0.
- **Vitest:** 11 files, 28/28 tests passed; gồm cấu hình production secret, SQLite session lifecycle, security headers và quyền sở hữu AI workspace.
- **Playwright:** 60/60 tests passed trên Desktop (`1440×900`), Tablet (`768×1024`) và Mobile (`390×844`).
- Provider AI thật không được gọi trong test; adapter được kiểm tra bằng fetch mock. Chưa xác minh endpoint/model thực tế vì người dùng sẽ cấu hình sau trong `.env`.

## 3. Kết quả kiểm thử thực tế — Giai đoạn 1 (bao gồm hồi quy Giai đoạn 0)

### 3.1. Lần chạy `npm run test:all` (sau chỉnh sửa cuối cùng)

#### Vitest (`tests/unit/`)
| File | Số test | Nội dung kiểm thử | Kết quả |
|---|---|---|---|
| `config.test.js` | 2 | Resolve `DB_PATH`, `PORT`, giữ nguyên `:memory:` | **PASS** |
| `icons.test.js` | 2 | Render SVG Lucide outline, escape `aria-label`, fallback an toàn | **PASS** |
| `database.test.js` | 3 | Tự tạo DB, migration `001` & seed `001`, bảo toàn dữ liệu, ràng buộc FK/UNIQUE | **PASS** |
| `app.test.js` | 3 | Trang chủ `/`, `/api/health`, xử lý lỗi 404 HTML & JSON | **PASS** |
| `design-system.test.js` | 2 | Route `/design-system`, nạp đầy đủ CSS/Fonts/JS assets | **PASS** |

- **Tổng Vitest:** 5 test files passed, **12 tests passed** (`962ms`).

#### Playwright (`tests/e2e/`)
| File | Viewport | Nội dung kiểm thử | Kết quả |
|---|---|---|---|
| `design-system.spec.js` | Desktop (`1440×900`) | Render `/design-system` không lỗi console/asset/overflow; Modal (mở + Escape); Toast; Tabs; Accordion; Portal sidebar collapse; Mega menu | **3/3 PASS** |
| `design-system.spec.js` | Tablet (`768×1024`) | Render `/design-system`, tương tác component, Portal sidebar collapse | **3/3 PASS** |
| `design-system.spec.js` | Mobile (`390×844`) | Render `/design-system`, tương tác component, Mobile Navigation Drawer | **3/3 PASS** |
| `smoke.spec.js` | Desktop / Tablet / Mobile | Trang chủ `/`, `/health`, trang lỗi 404 & link quay về trang chủ | **9/9 PASS** |

- **Tổng Playwright:** **18 passed** (`10.9s`).

## 4. Kết quả kiểm thử thực tế — Giai đoạn 2 (2026-12-10)

## 6. Lỗi phát hiện và cách khắc phục

## 5. Kết quả kiểm thử thực tế — Giai đoạn 3 (2026-12-10)

- **Vitest:** 6 files, **18/18 tests passed**, gồm kiểm tra auth service, phân quyền, CSRF, đăng ký, cập nhật hồ sơ và logout.
- **Playwright:** 3 files, **33/33 tests passed** trên Desktop, Tablet và Mobile; gồm auth, Design System và Public Website.
- `npm run test:all` thoát mã `0`. Trên Windows, tiến trình web server do Playwright khởi chạy có thể còn sống sau khi các test xong; dừng tiến trình test ở cổng `3100` để dọn dẹp.

- **Vitest:** 5 files, **14/14 tests passed**.
- **Playwright:** **24/24 tests passed** trên Desktop (`1440×900`), Tablet (`768×1024`) và Mobile (`390×844`). Bao gồm 9 kiểm tra Design System và 15 kiểm tra Public Website.
- `npm run test:all` hoàn tất với mã thoát `0`. Trên Windows, tiến trình web server test ở cổng `3100` còn mở sau khi toàn bộ kiểm tra đã báo `ok`; dừng tiến trình này giúp runner thoát sạch.

### Giai đoạn 0
1. **PowerShell Execution Policy chặn `npm.ps1`:** Sử dụng `npm.cmd` / `npx.cmd` trong PowerShell.
2. **Vitest v3 yêu cầu ESM `import` trong file test:** Chuyển `tests/unit/*.test.js` sang `import ... from 'vitest'`.
3. **Playwright `webServer.url` xung đột proxy & keep-alive shutdown:** Chuyển sang `port: 3100` và bổ sung `server.closeAllConnections()` trong `src/app.js`.

### Giai đoạn 1
1. **Strict mode locator trên trang chủ `/` (`smoke.spec.js`):** Khi tích hợp `footer-public.ejs`, thông điệp thương hiệu xuất hiện ở cả `#main-content` và `<footer>`. Đã giới hạn locator trong `smoke.spec.js` về `#main-content` để kiểm chứng chính xác phần hero.
2. **Phông chữ không phụ thuộc mạng ngoài:** Đã lưu trữ cục bộ 19 file `.woff2` (`Be Vietnam Pro` & `Inter`) trong `public/assets/fonts/` để tránh lỗi mạng/console khi chạy kiểm thử offline hoặc sandbox.


## Phase 4 regression results (2026-12-10)

- **Vitest:** 7 files, 19/19 tests passed, including the learner portal service and access-scoped operations.
- **Playwright:** 42/42 tests passed across desktop (1440x900), tablet (768x1024) and mobile (390x844), including portal enrollment, lesson completion, saving a resource, joining a group and reading notifications.
- On Windows, the Playwright-launched server may remain listening on port 3100 after all cases report `ok`; stop that test server to let the runner exit cleanly.


## Phase 5 regression results (2026-12-11)

- **Vitest:** 8 files, 20/20 tests passed, including lecturer course ownership, URL validation, course authoring and roster scoping.
- **Playwright:** 48/48 tests passed across desktop (1440x900), tablet (768x1024) and mobile (390x844), including lecturer course creation/publication and the learner-facing video/resource links.
- The E2E server runs as `node --expose-gc src/app.js`; shutdown collects unreachable SQLite statements before closing the native database handle.


## Phase 6 regression results (2026-12-11)

- **Vitest:** 9 files, 21/21 tests passed, including role/status changes, self-access protection, course publication, settings allow-listing and audit events.
- **Playwright:** 54/54 tests passed across desktop (1440x900), tablet (768x1024) and mobile (390x844), including admin workflows and role denial.
- The test runner starts one isolated E2E server for all viewport projects and forcibly stops that server after completion to avoid Node 24/better-sqlite3 teardown assertions between projects.


## WEB-03 Course Discovery coverage

- Vitest coverage in `tests/unit/courseDiscovery.test.js` verifies published-course visibility, database-backed instructors/categories/lesson counts, safe text matching, category filters, four supported sorts, SQL pagination, page clamping, input validation and URL-state construction.
- Controller state tests verify invalid query and database-error rendering with a retry path.
- Playwright coverage in `tests/e2e/course-discovery.spec.js` checks search, category filtering, sorting, grid/list state, refresh and browser history, pagination, clear-all, empty/error/loading states, mobile bottom sheet and viewport overflow at desktop, tablet and mobile.
- `npm.cmd run test:all` completed successfully: **Vitest 14 files, 39/39 tests passed; Playwright 87/87 passed** across desktop (1440×900), tablet (768×1024) and mobile (390×844).
- WEB-03 checks passed for database search and categories, backend sort and pagination, Grid/List, URL refresh and browser history, clear-all, empty/error/loading states, mobile filter sheet and horizontal overflow.

## WEB-04–06 public pages

- Vitest coverage: published course visibility, preview authorization, public lecturer opt-in, private account data exclusion, query validation, and unique follow state.
- Playwright coverage: course detail and preview/locked lesson behavior, public directory search, profile visibility, course links, and viewport overflow at 1440x900, 768x1024 and 390x844.
- Latest targeted WEB-04–06 E2E run: 9/9 passed. Full regression: Vitest 39/39 and Playwright 87/87, all passed.

## Admin lecturer upgrade approval

- Vitest checks filtered request listings, SQL pagination/order, pending-only decisions, approval role changes, required rejection reasons, repeat submissions, notifications/audit writes, and transaction rollback on notification failure.
- Playwright checks Admin request search, detail view, approval confirmation, rejection reason, updated account role/status, and Guest/Learner/Lecturer access restrictions across desktop, tablet and mobile.
- Latest targeted Admin approval run: Playwright 9/9 passed. Full regression: Vitest 44/44 and Playwright 96/96 passed.

## Authentication redirect and StudyHub AI

- Vitest covers safe same-origin redirects, role-gated return paths, AI provider config validation, timeout/error mapping, conversation ownership, retry eligibility and per-user rate limiting.
- Playwright uses a local mock OpenAI-compatible endpoint on port 3101 alongside the isolated E2E database. It checks real HTTP request/response handling, history persistence, retry without duplicate prompt, and admin-only connection testing. No live key is needed for tests.
- Live provider connectivity is intentionally not part of automated tests. Configure local `.env` and use the Admin **Kiểm tra kết nối** button.
- Follow `docs/AI_SETUP_VI.md` for provider/model/key setup and troubleshooting.

## 2026-12-13 authentication and AI recovery verification

- `npm.cmd run test:all`: Vitest **49/49 passed**; Playwright **99 passed, 3 skipped** across desktop, tablet and mobile.
- The three skipped checks exercise the unconfigured-provider view. The integrated test runner supplies a local compatible mock so it can exercise successful chat, provider rate-limit retry, history persistence and admin-only connection testing without a live API key.
- The user-facing provider connection still needs to be tested with a locally configured key from `.env`.

## Windows persistent local server checks (2026-12-13)

- PM2 persistent process was started on loopback port 80; `/health` and the homepage returned HTTP 200 using `curl --resolve` to route a test request for `studyhub.local` to loopback; the Windows hosts file itself was not changed.
- Start idempotency, Restart, Stop, Start after Stop, status, PM2 resurrection, and recovery after force-terminating the app worker were exercised. PM2 recovered the worker and health returned to `ok`.
- The test runner still passes with the app bound to loopback: Vitest 50/50; Playwright 99 passed, 3 skipped across desktop, tablet and mobile. Three configuration-empty UI cases are skipped because integrated E2E supplies the local mock provider.
- Windows hosts modification and Scheduled Task registration were not completed in this restricted shell because it did not hold an Administrator token. Run `setup-studyhub-local.bat` as Administrator once; then verify the task after a Windows sign-in. This session did not reboot Windows.
- `npm audit` reports 5 dependency-tree advisories (3 moderate, 2 critical) in development dependencies, including Vitest/tinypool and nodemon; npm reported no automatic fix available. PM2 itself was not among the reported vulnerable packages.

## 2026-12-13 Portal host foundation verification

- `npm.cmd test`: Vitest **56/56 passed** across 16 files, including host routing, cross-host auth handoff, token replay rejection, shared session-family logout invalidation, and public course privacy.
- `npm.cmd run test:e2e`: Playwright **102 passed, 3 skipped** across Desktop, Tablet and Mobile. The three skips remain the unconfigured-AI cases; the runner uses its isolated mock provider.
- Host-routing integration tests simulate requests for both configured hosts. The Windows hosts-file update for `studyhub.app.local` still requires rerunning `setup-studyhub-local.bat` with Administrator rights; live access through that new Windows hosts entry has not yet been verified in this run.

## 2026-12-13 Free Assessment and AI Consultation verification

- `npm.cmd test`: Vitest **61/61 passed** across 17 files. Coverage includes question visibility/ownership, profile validation, server-side grading, private attempt access, AI-consent enforcement, published-only recommendations, and the enrollment gate.
- `npm.cmd run test:all`: Playwright **102 passed, 3 skipped** across Desktop, Tablet and Mobile. Skips remain the unconfigured-AI workspace states; E2E uses an isolated local mock provider.
- E2E walks through goal entry, test-only question fixtures, required AI data-sharing consent, consultation, results review and explicit enrollment. Lecturer E2E creates an owned question through the Portal.
- Generic assessment fixtures are inserted only into the ignored E2E database. Normal seeds add questions only for six explicitly authored, source-backed study courses; they do not fill other courses with generic questions.
- Live-provider consultation is not part of automated tests. Invalid or unavailable provider responses leave a retry state without fabricated advice.
- After final profile/consent validation, targeted Learner + Lecturer Portal E2E: **15/15 passed** across Desktop, Tablet and Mobile.

## Study course content

- Seed `003_real_study_course_content` converts the two existing learner-course examples, while seed `004_four_sourced_courses` adds four more. All six are clearly attributed StudyHub-authored courses with local HTML guides, real external references, and 10 published course-specific MCQs per course.
- `realCourseContent.test.js` checks clean-database seeding, question/options integrity, non-predictable answer positions and the presence of the local study-guide files and source links.
- `publicPages.test.js` checks that public resource links are returned only when attached to explicitly previewable lessons. Learner Portal E2E checks the guide is available and can be saved to the personal library.
- A course is not described as university-certified; the linked sources support the material but do not imply endorsement.
- Verified 2026-12-14: `npm.cmd test` passed Vitest **64/64**; `npm.cmd run test:e2e` passed Playwright **105**, with **3 skipped**. The skips are the existing AI-unconfigured cases; Playwright used the isolated mock AI provider and isolated E2E database.

## Local HTTPS security checks

- Added configuration coverage for disabling proxy trust by default, loopback-only proxy trust, and secure cookies in production or explicitly configured HTTPS development.
- Added an Express session-cookie integration check for `Secure`, `HttpOnly`, and `SameSite=Lax` when the request is marked HTTPS by the configured loopback proxy; plain HTTP must not receive the Secure cookie.
- `npm.cmd run test:all`: Vitest **63/63 passed**; Playwright **102 passed, 3 skipped**. The skips are the existing AI-unconfigured states; E2E runs against its isolated mock provider.
- Windows service, trusted CA, live Website/Portal TLS, login/logout and LAN port-isolation checks remain pending an elevated machine setup and browser run.

## Lecturer upgrade application and access governance

- Vitest covers application snapshot persistence, HTTPS link validation, the seven-day rejection cooldown, direct admin role grants, session revocation, notifications, and single-use invitation provisioning.
- Targeted Playwright verification covers account-access updates, application submission and reviewer display, invite link acceptance, rejection, and access control. Admin-created invitation links are single use and expire after seven days; outbound email delivery remains unconfigured.
- Verified 2026-12-14: `npm.cmd test` passed Vitest 66/66. Targeted Playwright run passed 7/7 Desktop Chromium tests. `npm.cmd run db:init` applied migration 015 to the local development database without running seeds.

## UI/UX redesign prototype (2026-12-15)

- Added a separate Playwright viewport project for redesign checks at laptop `1024×768`; the existing full-suite projects remain Desktop `1440×900`, Tablet `768×1024`, and Mobile `390×844`.
- Final full regression after drawer focus management: `npm.cmd run test:all` ran Vitest **66/66 passed** and Playwright **141 passed, 3 skipped, 0 failed** (144 total) across Desktop, Tablet, Laptop checks and Mobile. The three skips are the expected AI-unconfigured states in tests that run with a mock provider.
- Focused responsive E2E checks passed **36/36** across Desktop, Tablet, Laptop and Mobile. These cover all seven Public Website pages, Learner Portal routes, Lecturer workspace routes, Admin pages, and layout/overflow checks.
- Focused accessibility/responsive checks passed **18/18** across the four projects. They verify accessible names and image alt attributes on public pages, keyboard skip-link focus, reduced-motion behavior, Portal labels/overflow, mobile drawer focus trapping, and focus restoration. The design-system modal also passed a targeted mobile keyboard test after adding the same focus trap and return-focus behavior.
- The Admin mobile regression initially exposed horizontal overflow on `/admin/users` caused by the generic 690px table minimum width overriding the responsive account-card layout. A scoped mobile rule now resets that table to `min-width: 0`; both the route smoke check and role-update workflow pass on mobile and tablet.
- The Admin user-access view can contain many accumulated E2E accounts, so the accessibility helper excludes its full table scan to avoid creating a test-only performance bottleneck. Its responsive layout is checked, the first-page interactions remain covered by workflow tests, and the template associates role/status/reason controls with labels.
- Playwright uses `data/studyhub.e2e.db`; no development database or user accounts are used for these checks.
