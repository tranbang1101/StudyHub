# Nhật ký thay đổi (CHANGELOG)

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
