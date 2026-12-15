# Định hướng Thiết kế UI/UX (UI/UX DESIGN)

> **Cập nhật visual refresh (15/12/2026):** Hướng đã duyệt là Product-led EdTech rực rỡ với bố cục module/hình học; xanh StudyHub làm neo, thêm teal cho tiến độ, indigo cho AI, amber làm điểm nhấn. Visual refresh bước đầu đã áp dụng cho cả 7 trang Public Website và các view Learner, Lecturer, Admin hiện có. Đã kiểm tra labels/alt, keyboard focus, reduced motion và focus trap của drawer/modal; rà soát WCAG 2.2 AA và visual polish chi tiết vẫn tiếp tục theo [UI/UX redesign audit](UI_UX_REDESIGN_AUDIT.md).

## 1. Phong cách chủ đạo

**Hybrid Modern Interactive EdTech** — hiện đại, chuyên nghiệp, thân thiện, trực quan, có tính tương tác, cân bằng giữa thẩm mỹ và khả năng sử dụng, không lạm dụng gradient hoặc hiệu ứng trang trí.

## 2. Hệ thống màu sắc (Brand Identity)

| Token | Mã màu | Mục đích |
|---|---|---|
| Primary Blue | `#336BCC` (`--sh-primary`) | Màu thương hiệu chính, CTA, trạng thái tương tác |
| Accent Indigo | `#6558D3` (`--sh-accent`) | Điểm nhấn phụ |
| Background | `#F5F7FB` (`--sh-bg`) | Nền trang tổng thể |
| Dark Navy | `#172B4D` (`--sh-navy`) | Tiêu đề, chữ nhấn mạnh |
| White | `#FFFFFF` (`--sh-white`) | Nền thẻ, header, bề mặt chính |
| Gray 50–900 | `#F8FAFC` – `#0F172A` | Phân tầng nền, viền `#E2E8F0` và văn bản |
| Status | `#16A34A`, `#D97706`, `#DC2626`, `#2563EB` | Success, Warning, Danger, Info |

## 3. Typography & Spacing (Đã triển khai tại Giai đoạn 1)

- **Font tự lưu trữ (`public/assets/fonts/` + `public/assets/css/fonts.css`):** `Be Vietnam Pro` (ưu tiên tiếng Việt) và `Inter` (nội dung tiếng Anh), weights `400, 500, 600, 700`.
- **Type Scale (`tokens.css` & `base.css`):** Display (`32–40px` Bold), H1 (`28px`), H2 (`22px`), H3 (`18px`), H4 (`16px`), Body (`14–16px`), Caption (`12px`).
- **Spacing system:** Bội số 4px (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`).
- **Border radius:** `4px`, `8px` (input/button), `12px–16px` (card/modal), avatar tròn (`9999px`).
- **Icon System:** Lucide outline SVG helper tại `src/utils/icons.js` (`app.locals.icon`).

## 4. Thư viện Component & Layout (Giai đoạn 1)

- **Stylesheets:** `tokens.css`, `base.css`, `components.css`, `fonts.css`.
- **Shared JS (`public/assets/js/ui.js`):** Modals (hỗ trợ Escape & trả focus), Dropdowns / Mega Menu, Mobile Navigation Drawer, Toast Region (`StudyHubUI.toast`), Tabs, Accordions, Portal Sidebar Collapse (`248px` <-> `72px`), Upload dropzone preview & validation.
- **EJS Partials (`src/views/partials/`):** `head.ejs`, `header-public.ejs`, `footer-public.ejs`, `toast-region.ejs`, `empty-state.ejs`.
- **Trang kiểm chứng trực quan:** `/design-system`.

## 5. Responsive & Accessibility (WCAG 2.2 AA)

- **Breakpoints:** Mobile (`<768px`), Tablet (`768–1023px`), Laptop (`1024–1279px`), Desktop (`>=1280px`).
- **Accessibility:** Skip link, focus-visible rõ ràng, `aria-expanded` / `aria-selected` / `aria-invalid` / `role="progressbar"` / `role="dialog"`, không dùng màu làm tín hiệu duy nhất, hỗ trợ `prefers-reduced-motion`.

## 6. Public Website (Giai đoạn 2)

- Trang chủ `/` hiện có 14 section: hero, định hướng, khóa học công khai từ DB, hệ sinh thái, StudyHub AI, thư viện tri thức, Study Groups, các bước bắt đầu, đối tượng sử dụng, gói tài khoản, cam kết minh bạch, FAQ và CTA cuối trang.
- Trang `/about` giới thiệu định hướng, nguyên tắc, hệ sinh thái và lộ trình dự án. Các mốc lộ trình được ghi là thông tin dự án, không phải thống kê vận hành.
- Trang `/ai` giải thích vai trò trợ lý, các hình thức hỗ trợ, nguyên tắc kiểm chứng và thông tin hạn mức chưa được công bố.
- Mega menu và mobile drawer liên kết đến các trang và section hiện có; footer dùng chung trên các trang công khai.
- Các mockup không tải ảnh hoặc thư viện ngoài. Tên tài liệu và hội thoại trong mockup được ghi rõ là dữ liệu minh họa.
- Giá Premium, số lượt AI, thời gian đặt lại và quyền lợi định lượng được để ở trạng thái chưa công bố cho đến khi có xác nhận.
- Stylesheet của nhóm trang: `public/assets/css/public.css`.
