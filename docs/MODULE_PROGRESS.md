# Tiến độ các Module (MODULE PROGRESS)

| Giai đoạn | Hạng mục | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| **Giai đoạn 0** | Khởi tạo dự án & hạ tầng | **Hoàn thành (đã push `develop`)** | Express, EJS, SQLite, môi trường và tài liệu nền |
| **Giai đoạn 1** | Design Foundation | **Hoàn thành (đã push `develop`)** | Tokens, font cục bộ, component library, UI interactions, `/design-system` |
| **Giai đoạn 2** | Public Website (WEB-01, WEB-02, WEB-07) | **Hoàn thành trên `feature/phase-2-public-website`** | Home có 13 section; About Us, StudyHub AI; 14 unit/integration và 24 E2E pass |
| Giai đoạn 3 | Authentication & RBAC | Chưa bắt đầu | - |
| Giai đoạn 4 | Learner Portal | Chưa bắt đầu | - |
| Giai đoạn 5 | Lecturer Portal | Chưa bắt đầu | - |
| Giai đoạn 6 | Admin Portal | Chưa bắt đầu | - |
| Giai đoạn 7 | AI Workspace & tích hợp nâng cao | Chưa bắt đầu | - |
| Giai đoạn 8 | Hoàn thiện, bảo mật & báo cáo | Chưa bắt đầu | - |

## Giai đoạn 2 — Public Website

- [x] Thay trang xác minh hệ thống `/` bằng trang giới thiệu StudyHub gồm 13 section.
- [x] Tạo trang giới thiệu `/about`.
- [x] Tạo trang giới thiệu StudyHub AI `/ai`.
- [x] Cập nhật điều hướng desktop, mega menu, mobile drawer và footer.
- [x] Thêm stylesheet riêng cho các trang công khai, responsive theo breakpoint hiện có.
- [x] Ghi rõ dữ liệu giao diện minh họa; không đặt giá, số lượt AI hoặc chu kỳ reset chưa xác nhận.
- [x] Vitest: 5 files, 14/14 tests pass.
- [x] E2E: 24 test cases đã báo `ok` trên Desktop, Tablet, Mobile (bao gồm public website và design system).
- [x] Toàn bộ suite thoát với mã 0 sau khi dừng web server test bị sót ở cổng `3100`.
- [ ] Rà soát hiển thị và điều hướng trên Desktop, Tablet, Mobile.
