# BÁO CÁO THỰC TẬP / ĐỒ ÁN CHUYÊN NGÀNH (CẬP NHẬT GIAI ĐOẠN 1)

> Tài liệu này được cập nhật liên tục dựa trên mã nguồn, cơ sở dữ liệu, giao diện và kết quả kiểm thử thực tế qua từng giai đoạn. Không điền sẵn số liệu hoặc chức năng chưa triển khai.

## 1. Trang bìa *(Cập nhật thông tin sinh viên, giảng viên hướng dẫn và đơn vị thực tập khi hoàn thiện)*
## 2. Lời cảm ơn *(Cập nhật ở giai đoạn hoàn thiện)*
## 3. Nhận xét của đơn vị thực tập *(Cập nhật ở giai đoạn hoàn thiện)*
## 4. Nhận xét của giảng viên hướng dẫn *(Cập nhật ở giai đoạn hoàn thiện)*
## 5. Mục lục
## 6. Danh mục hình ảnh
## 7. Danh mục bảng
## 8. Danh mục từ viết tắt

---

## Chương 1: Tổng quan đơn vị và đề tài
- **Tên đề tài:** Xây dựng hệ sinh thái học tập trực tuyến StudyHub.
- **Thông điệp thương hiệu:** Kết nối tri thức, kiến tạo hành trình học tập.
- **Mục tiêu:** Xây dựng nền tảng kết hợp khóa học miễn phí, thư viện tri thức, cộng tác học tập theo nhóm (Study Groups) và trợ lý AI học tập.
- **Trạng thái hiện tại:** Đã hoàn thành Giai đoạn 0 (khởi tạo hạ tầng) và Giai đoạn 1 (Design Foundation).

## Chương 2: Cơ sở lý thuyết và công nghệ
- Node.js LTS, Express.js, EJS, HTML5/CSS3/Vanilla JS, SQLite (`better-sqlite3`), `express-session`, `bcryptjs`, `dotenv`, Vitest, Playwright, Git/GitHub.

## Chương 3: Phân tích yêu cầu và thiết kế hệ thống
- Tham chiếu chi tiết tại [REQUIREMENTS.md](REQUIREMENTS.md), [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), [DATABASE_DESIGN.md](DATABASE_DESIGN.md) và [UI_UX_DESIGN.md](UI_UX_DESIGN.md).

## Chương 4: Triển khai và xây dựng hệ thống
- **Giai đoạn 0:** Cấu trúc module `src/`, tự động khởi tạo & migration SQLite tại `data/studyhub.db`, Express app factory `src/app.js` và endpoint `/`, `/health`, `/api/health`.
- **Giai đoạn 1:** Xây dựng hệ thống Design Tokens (`tokens.css`), font tự lưu trữ (`Be Vietnam Pro`, `Inter`), thư viện component dùng chung (`components.css`, `ui.js`, EJS partials, `src/utils/icons.js`), bố cục Portal Shell (`248px`/`72px` Sidebar, `64px` Topbar, Right Panel) và trang kiểm chứng `/design-system`.

## Chương 5: Kiểm thử và đánh giá
- Tham chiếu kết quả chạy Vitest và Playwright thực tế tại [TESTING.md](TESTING.md).

## Chương 6: Kết luận và hướng phát triển
- *(Sẽ tổng kết sau khi hoàn thành các giai đoạn triển khai và kiểm thử tổng thể).*

## Tài liệu tham khảo & Phụ lục
- *(Sẽ bổ sung đầy đủ ở Giai đoạn 8).*
