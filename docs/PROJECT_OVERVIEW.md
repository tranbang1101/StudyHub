# Tổng quan dự án StudyHub

## 1. Giới thiệu chung

- **Tên dự án:** StudyHub
- **Thông điệp thương hiệu:** Kết nối tri thức, kiến tạo hành trình học tập.
- **Mục tiêu:** Xây dựng hệ sinh thái học tập trực tuyến kết hợp nền tảng khóa học miễn phí, trợ lý AI học tập, thư viện tri thức và không gian cộng tác học tập (Study Groups).
- **Quy mô nhóm:** 2 thành viên.

## 2. Kiến trúc sản phẩm tổng thể

StudyHub gồm hai khu vực giao diện chính dùng chung cơ sở dữ liệu và hệ thống xác thực tập trung:

1. **Public Website (`studyhub.vn`):** Trang giới thiệu công khai không cần đăng nhập (giai đoạn đầu triển khai WEB-01 Home, WEB-02 About Us, WEB-07 StudyHub AI Introduction).
2. **Web App Portal (`portal.studyhub.vn`):** Không gian làm việc sau đăng nhập, tách biệt theo quyền hạn:
   - Learner Portal
   - Lecturer Portal
   - Admin Portal

## 3. Lộ trình 8 giai đoạn

- **Giai đoạn 0:** Khởi tạo dự án, cấu hình Express, EJS, SQLite, Vitest, Playwright, Git và tài liệu nền tảng.
- **Giai đoạn 1:** Design Foundation (Design Tokens, Component Library, Responsive, Accessibility WCAG 2.2 AA).
- **Giai đoạn 2:** Public Website (WEB-01, WEB-02, WEB-07).
- **Giai đoạn 3:** Authentication & RBAC.
- **Giai đoạn 4:** Learner Portal.
- **Giai đoạn 5:** Lecturer Portal.
- **Giai đoạn 6:** Admin Portal.
- **Giai đoạn 7:** Tích hợp StudyHub AI & các module nâng cao.
- **Giai đoạn 8:** Hoàn thiện, kiểm thử tổng thể, bảo mật, tối ưu và báo cáo thực tập.
