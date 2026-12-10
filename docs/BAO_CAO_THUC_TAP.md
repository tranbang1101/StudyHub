# BÁO CÁO THỰC TẬP / ĐỒ ÁN CHUYÊN NGÀNH (BẢN TIẾN ĐỘ GIAI ĐOẠN 8)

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
- **Trạng thái hiện tại:** Đã hoàn thành triển khai các Giai đoạn 0–8 theo phạm vi mã nguồn hiện có. AI provider thật chưa cấu hình; các thông tin cá nhân, đơn vị và nhận xét trong trang bìa vẫn cần người thực tập bổ sung.

## Chương 2: Cơ sở lý thuyết và công nghệ
- Node.js LTS, Express.js, EJS, HTML5/CSS3/Vanilla JS, SQLite (`better-sqlite3`), `express-session`, `bcryptjs`, `dotenv`, Vitest, Playwright, Git/GitHub.

## Chương 3: Phân tích yêu cầu và thiết kế hệ thống
- Tham chiếu chi tiết tại [REQUIREMENTS.md](REQUIREMENTS.md), [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), [DATABASE_DESIGN.md](DATABASE_DESIGN.md) và [UI_UX_DESIGN.md](UI_UX_DESIGN.md).

## Chương 4: Triển khai và xây dựng hệ thống
- **Giai đoạn 0:** Cấu trúc module `src/`, tự động khởi tạo & migration SQLite tại `data/studyhub.db`, Express app factory `src/app.js` và endpoint `/`, `/health`, `/api/health`.
- **Giai đoạn 1:** Xây dựng hệ thống Design Tokens (`tokens.css`), font tự lưu trữ (`Be Vietnam Pro`, `Inter`), thư viện component dùng chung (`components.css`, `ui.js`, EJS partials, `src/utils/icons.js`), bố cục Portal Shell (`248px`/`72px` Sidebar, `64px` Topbar, Right Panel) và trang kiểm chứng `/design-system`.
- **Giai đoạn 2–6:** Website công khai; xác thực và RBAC; Learner Portal; Lecturer Portal; Admin Portal; các migration tăng dần và phân quyền ở server.
- **Giai đoạn 7:** Workspace AI lưu hội thoại riêng theo user và adapter OpenAI-compatible. Gửi prompt cần endpoint/model cấu hình trong `.env`; chưa khai báo hạn mức hoặc giá.
- **Giai đoạn 8:** Đưa session vào SQLite, buộc secret production đủ dài, giới hạn request body và thiết lập các header bảo mật cơ bản. Regression cuối: Vitest 28/28 và Playwright 60/60 trên ba viewport.

## Chương 5: Kiểm thử và đánh giá
- Tham chiếu kết quả chạy Vitest và Playwright thực tế tại [TESTING.md](TESTING.md).

## Chương 6: Kết luận và hướng phát triển
- StudyHub đã hiện thực website công khai, xác thực và phân quyền, Learner/Lecturer/Admin Portal, cùng workspace AI có adapter cấu hình được. Các luồng có dữ liệu được lưu trong SQLite và kiểm tra quyền truy cập phía máy chủ.
- Regression hiện tại đạt Vitest 28/28 và Playwright 60/60 trên Desktop, Tablet, Mobile. Đây là kết quả tự động; chưa thay thế kiểm thử người dùng hoặc đánh giá bảo mật độc lập.
- Trước khi dùng AI thật, cần cấu hình endpoint/model tương thích trong `.env` và xác minh theo điều khoản/quyền riêng tư của provider. Không có API key, giá hoặc hạn mức được xác nhận trong repo.
- Trước khi nộp báo cáo chính thức, cần điền thông tin sinh viên/đơn vị/giảng viên, bổ sung nhận xét có thật, ảnh chụp màn hình và tài liệu tham khảo theo yêu cầu của cơ sở đào tạo.

## Tài liệu tham khảo & Phụ lục
- Tài liệu kỹ thuật nội bộ: [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md), [REQUIREMENTS.md](REQUIREMENTS.md), [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), [DATABASE_DESIGN.md](DATABASE_DESIGN.md), [TESTING.md](TESTING.md), [GIT_WORKFLOW.md](GIT_WORKFLOW.md).
- Phụ lục đề xuất: ảnh giao diện theo ba viewport, sơ đồ dữ liệu cập nhật, bảng kết quả test cuối và hướng dẫn cấu hình `.env` đã loại bỏ bí mật.
