# Định hướng Thiết kế UI/UX (UI/UX DESIGN)

## 1. Phong cách chủ đạo

**Hybrid Modern Interactive EdTech** — hiện đại, chuyên nghiệp, thân thiện, trực quan, có tính tương tác, cân bằng giữa thẩm mỹ và khả năng sử dụng, không lạm dụng gradient hoặc hiệu ứng trang trí.

## 2. Hệ thống màu sắc (Brand Identity)

| Token | Mã màu | Mục đích |
|---|---|---|
| Primary Blue | `#336BCC` | Màu thương hiệu chính, CTA, trạng thái tương tác |
| Accent Indigo | `#6558D3` | Điểm nhấn phụ |
| Background | `#F5F7FB` | Nền trang tổng thể |
| Dark Navy | `#172B4D` | Tiêu đề, chữ nhấn mạnh |
| White | `#FFFFFF` | Nền thẻ, header, bề mặt chính |
| Gray 50–900 | `#F8FAFC` – `#0F172A` | Phân tầng nền, viền `#E2E8F0` và văn bản |
| Status | `#16A34A`, `#D97706`, `#DC2626`, `#2563EB` | Success, Warning, Danger, Info |

## 3. Typography & Spacing

- **Font:** `Be Vietnam Pro` (ưu tiên tiếng Việt) và `Inter`.
- **Spacing system:** Bội số 4px (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`).
- **Border radius:** `4px`, `8px` (input/button), `12px–16px` (card/modal).

## 4. Responsive & Accessibility

- **Breakpoints:** Mobile (`<768px`), Tablet (`768–1023px`), Laptop (`1024–1279px`), Desktop (`>=1280px`).
- **Tiêu chuẩn:** Hướng tới WCAG 2.2 AA (độ tương phản, focus-visible rõ ràng, điều hướng bàn phím, `prefers-reduced-motion`).

> **Giai đoạn 0:** Mới khởi tạo `public/assets/css/base.css` ở mức nền tảng để phục vụ trang kiểm chứng hệ thống. Thư viện component dùng chung đầy đủ sẽ được xây dựng ở **Giai đoạn 1 – Design Foundation**.
