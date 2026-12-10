# Tiến độ các Module (MODULE PROGRESS)

| Giai đoạn | Hạng mục | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| **Giai đoạn 0** | Khởi tạo dự án & Hạ tầng | **Hoàn thành (đã push `develop`)** | Node.js, npm, Git, Express, EJS, SQLite, Vitest, Playwright, tài liệu nền |
| **Giai đoạn 1** | Design Foundation | **Hoàn thành (chờ xác nhận)** | Design Tokens, local fonts, Lucide SVG helper, Component Library, JS interactions, `/design-system` |
| Giai đoạn 2 | Public Website (WEB-01, WEB-02, WEB-07) | Chưa bắt đầu | Chờ xác nhận chuyển sang Giai đoạn 2 |
| Giai đoạn 3 | Authentication & RBAC | Chưa bắt đầu | - |
| Giai đoạn 4 | Learner Portal | Chưa bắt đầu | - |
| Giai đoạn 5 | Lecturer Portal | Chưa bắt đầu | - |
| Giai đoạn 6 | Admin Portal | Chưa bắt đầu | - |
| Giai đoạn 7 | AI Workspace & Tích hợp nâng cao | Chưa bắt đầu | - |
| Giai đoạn 8 | Hoàn thiện, bảo mật & Báo cáo | Chưa bắt đầu | - |

## Chi tiết Giai đoạn 1 — Design Foundation

- [x] Lưu trữ cục bộ font `Be Vietnam Pro` & `Inter` (`public/assets/fonts/` + `fonts.css`)
- [x] Xây dựng Design Tokens (`tokens.css`) và Base Styles (`base.css`) theo Brand Identity StudyHub
- [x] Xây dựng Lucide outline icon helper (`src/utils/icons.js`) gắn vào `app.locals.icon`
- [x] Xây dựng Component Library (`components.css`) đầy đủ trạng thái: Buttons, Inputs, Selects, Textareas, Checkboxes, Radios, Modals, Dropdowns, Mega Menu, Mobile Drawer, Toasts, Tooltips, Cards, Responsive Tables, Stats, Progress bars, Empty/Loading/Error states, Upload, AI & Learning components, Portal Shell (`248px`/`72px` Sidebar, `64px` Topbar, Right Panel)
- [x] Xây dựng controller & trang kiểm chứng `/design-system` (`src/controllers/designSystemController.js`, `src/views/public/design-system.ejs`)
- [x] Kiểm thử Unit (Vitest) và E2E (Playwright Desktop/Tablet/Mobile)
