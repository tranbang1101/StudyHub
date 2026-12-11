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
