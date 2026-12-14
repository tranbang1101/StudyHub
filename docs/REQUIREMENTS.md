# Đặc tả yêu cầu hệ thống (REQUIREMENTS)

## 1. Yêu cầu chức năng theo vai trò

### 1.1. Vai trò người dùng (Giai đoạn đầu)
- **Learner (Người học):** Truy cập khóa học miễn phí, học video/tài liệu (PDF, Word, PowerPoint), theo dõi tiến độ, khai thác Thư viện tri thức, tham gia Study Groups và sử dụng StudyHub AI theo hạn mức gói tài khoản.
- **Lecturer (Giảng viên):** Quản lý khóa học, nội dung chương/bài học, video bài giảng, học liệu và theo dõi danh sách học viên.
- **Admin (Quản trị viên):** Quản lý tài khoản, vai trò, khóa học, cấu hình hệ thống, cấu hình hạn mức AI và xem nhật ký kiểm toán (Audit Logs). Không mặc định đọc nội dung hội thoại AI riêng tư của người dùng.

*(Lưu ý: Chưa triển khai vai trò Training Center, lớp học trực tuyến, bài tập/quiz trực tuyến, diễn đàn thảo luận).*

### 1.2. Gói tài khoản và nguyên tắc dịch vụ
- Có 2 cấp tài khoản: `Free` và `Premium`.
- Đăng ký tài khoản và tham gia toàn bộ khóa học đều miễn phí; không hiển thị giá bán khóa học.
- Không tự ý đặt giá Premium, số lượt AI hoặc thời gian reset khi chưa được xác nhận.
- Khi hết hạn mức AI: khóa tạm thời đúng tính năng hết hạn mức, giữ nguyên lịch sử và dữ liệu người dùng.

## 2. Yêu cầu phi chức năng

- **Độc lập hạ tầng:** Chạy thuần Node.js + SQLite, không phụ thuộc XAMPP, Apache, PHP, MySQL.
- **Bảo mật:** Hash mật khẩu bằng `bcryptjs`, session an toàn (`httpOnly`, `sameSite`), kiểm tra phân quyền phía server, validate dữ liệu đầu vào, bảo vệ bí mật qua biến môi trường `.env`.
- **Giao diện & Trải nghiệm:** Phong cách Hybrid Modern Interactive EdTech, responsive trên Mobile (`<768px`), Tablet (`768–1023px`), Laptop (`1024–1279px`), Desktop (`>=1280px`), hướng tới chuẩn WCAG 2.2 AA.
- **Kiểm thử & Độ tin cậy:** Unit test với Vitest trên DB độc lập, E2E test với Playwright trên cả 3 kích thước màn hình (Desktop `1440×900`, Tablet `768×1024`, Mobile `390×844`).


## Phase 5 Lecturer Portal scope

- Lecturers create and manage only their own course drafts, modules, lessons and course materials.
- Lessons may reference an http/https video URL; materials may reference an http/https resource URL. The application does not provide file upload/storage yet.
- Lecturers can publish or unpublish owned courses and view enrolled learners with their completed lesson counts.
- Lecturer accounts are assigned by the future Admin Portal; public registration continues to create Learner accounts only.


## Phase 6 Admin Portal scope

- Administrators manage user roles/statuses and course publication; public registration remains Learner-only.
- Access changes are audited; administrators cannot modify their own access and the final active administrator is protected.
- Administrators may update existing non-secret system settings and inspect a read-only audit log.
- AI quotas remain unset until approved values are supplied.

## Public Website WEB-04–06

- WEB-04 exposes published course details and public curriculum metadata. Lesson content is delivered publicly only for explicit preview lessons; enrollment reuses the learner portal transaction and constraints.
- WEB-05 searches, filters, sorts and paginates only opt-in public Lecturer profiles.
- WEB-06 renders public lecturer data, follows, share links and the lecturer's published courses. Private account fields are excluded.
- Ratings/reviews and profile fields without real source data are omitted or shown as empty states.

- WEB-05 allows active Learners to submit a pending Lecturer upgrade request; it does not grant the role automatically.
- The Admin Portal can search, filter and paginate these requests. Admin-only approval promotes an active Learner; rejection requires a reason and retains the Learner role. Both decisions record the reviewer/time and use the existing audit and notification tables.
- Each application stores a snapshot of expertise, short bio, education, experience, portfolio/CV/certificate links and planned course description; resubmission after rejection is available after seven days.
- Admin access changes require a reason, are audit logged, notify the affected account and revoke existing session families. Suspension is explained during valid-password login.
- Admins can issue a single-use Lecturer invitation link, valid seven days, for an unregistered email. The recipient sets their own password; email delivery is manual and outside the app.
