# StudyHub

> **Kết nối tri thức, kiến tạo hành trình học tập.**

StudyHub là hệ sinh thái học tập trực tuyến tích hợp nền tảng khóa học miễn phí, thư viện tri thức, không gian cộng tác học tập theo nhóm (Study Groups) và trợ lý học tập AI theo ngữ cảnh. Dự án được phát triển theo lộ trình bài bản cho đồ án chuyên ngành Công nghệ thông tin và dự án thực tập.

---

## 1. Mục tiêu dự án

- Xây dựng hệ sinh thái học tập trực tuyến hoàn chỉnh, chạy độc lập trên Node.js và SQLite, không phụ thuộc XAMPP/Apache/PHP/MySQL.
- Phân tách rõ khu vực **Public Website** (`studyhub.vn`) và **Web App Portal** (`portal.studyhub.vn`) dành cho 3 vai trò: **Learner**, **Lecturer**, **Admin**.
- Đảm bảo tính ổn định, dễ bảo trì, phân quyền phía server, có tài liệu kỹ thuật đầy đủ và kiểm thử tự động (Vitest + Playwright).

## 2. Các chức năng định hướng chính

- **Public Website:** Giới thiệu hệ sinh thái StudyHub (Trang chủ, Giới thiệu, Giới thiệu StudyHub AI).
- **Authentication & RBAC:** Đăng ký, đăng nhập, đăng xuất, quản lý phiên an toàn, phân quyền 3 vai trò (`learner`, `lecturer`, `admin`) và 2 cấp tài khoản (`free`, `premium`).
- **Learner Portal:** Dashboard học tập, học khóa học (video, PDF, Word, PowerPoint), theo dõi tiến độ, Thư viện tri thức, Nhóm học tập (Study Groups), thông báo và StudyHub AI Workspace.
- **Lecturer Portal:** Quản lý khóa học, nội dung bài giảng, video, tài liệu và học viên.
- **Admin Portal:** Quản lý người dùng, vai trò, khóa học, cấu hình hệ thống, hạn mức AI và nhật ký kiểm toán.

> **Trạng thái hiện tại:** Repository chứa các hạng mục được phát triển qua nhiều giai đoạn; điều này không xác nhận mọi giai đoạn đã được nghiệm thu. Phase 3 chưa được nghiệm thu: đăng ký tài khoản tiếp tục tắt cho đến khi chủ dự án phê duyệt và công bố Terms/Privacy; Google OAuth và gửi email qua SMTP cần cấu hình dịch vụ thật. Xem [tiến độ module](docs/MODULE_PROGRESS.md).

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Runtime | Node.js LTS |
| Package Manager | npm |
| Backend | Express.js |
| Template Engine | EJS |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Database | SQLite (`better-sqlite3`) |
| Authentication | `express-session`, `bcryptjs` |
| Environment | `dotenv` |
| Unit Testing | Vitest |
| E2E Testing | Playwright |
| Version Control | Git, GitHub |

## 4. Yêu cầu môi trường

- **Node.js** LTS (khuyến nghị v20+ hoặc bản LTS hiện tại)
- **npm**
- **Git**

Lưu ý cho Windows PowerShell: nếu PowerShell chặn chạy `npm.ps1` do Execution Policy, có thể dùng `npm.cmd` / `npx.cmd` hoặc chạy trong Command Prompt (`cmd`) / Git Bash.

## 5. Hướng dẫn cài đặt

1. Clone repository:
   ```bash
   git clone https://github.com/tranbang1101/StudyHub.git
   cd StudyHub
   ```
2. Cài đặt dependencies:
   ```bash
   npm install
   ```
3. Cài đặt trình duyệt Chromium cho Playwright (phục vụ E2E testing):
   ```bash
   npx playwright install chromium
   ```

## 6. Hướng dẫn cấu hình `.env`

Sao chép `.env.example` thành `.env` tại thư mục gốc dự án:

```bash
cp .env.example .env
```

Hoặc trên Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Các biến môi trường chính:

- `NODE_ENV`: `development` | `test` | `production`
- `PORT`: Cổng chạy server (mặc định `3000`)
- `DB_PATH`: Đường dẫn file SQLite (mặc định `data/studyhub.db`)
- `SESSION_SECRET`: Chuỗi bí mật ký cookie session (thay bằng chuỗi ngẫu nhiên bảo mật ở môi trường cục bộ)
- `AI_PROVIDER`: Dùng `openai-compatible` khi cấu hình provider.
- `AI_BASE_URL`: URL gốc API, ví dụ kết thúc bằng `/v1`.
- `AI_MODEL`: Tên model do endpoint bạn chọn cung cấp.
- `AI_API_KEY`: Tùy chọn cho endpoint self-hosted; giữ khóa trong `.env`, không commit.
- `AI_TIMEOUT_MS`: Thời gian chờ request (mặc định 30 giây; tối đa 120 giây).

> Chưa cấu hình đủ provider thì composer AI vẫn bị khóa. StudyHub không tự đặt model, giá hoặc hạn mức sử dụng.

### Authentication & tài khoản

Đăng ký tài khoản mới được giữ **tắt mặc định**. Chỉ bật sau khi chủ dự án phê duyệt và thực sự công bố cả `/terms-of-service` lẫn `/privacy-policy`, rồi đặt:

- `TERMS_OF_SERVICE_PUBLISHED=true` và `PRIVACY_POLICY_PUBLISHED=true`
- `TERMS_OF_SERVICE_VERSION` và `PRIVACY_POLICY_VERSION` thành mã phiên bản nội dung đã công bố
- `ACCOUNT_REGISTRATION_ENABLED=true`

Ứng dụng từ chối khởi động nếu bật đăng ký nhưng thiếu cờ công bố hoặc phiên bản. Đây là cổng cấu hình, không thay thế việc chủ dự án rà soát nội dung pháp lý. Không bật khi hai trang còn nội dung chờ xác nhận.

Email xác minh và đặt lại mật khẩu cần SMTP để gửi ra ngoài. Cấu hình `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`; nếu nhà cung cấp yêu cầu xác thực, cấu hình cả `SMTP_USER` và `SMTP_PASSWORD`. Không có SMTP, development/test chỉ giữ thư trong bộ nhớ: development có thể xem tại `/dev/mailbox` từ loopback; test dùng `/__test/mailbox`. Production không dùng outbox giả và sẽ báo lỗi gửi thư nếu SMTP chưa được cấu hình.

Google OAuth là tùy chọn. Cấu hình đủ `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` và đăng ký chính xác callback URL đó với Google OAuth client (đường dẫn StudyHub là `/auth/google/callback`; production phải dùng HTTPS). Không cấu hình đủ ba biến thì nút đăng nhập Google không hoạt động. Tài khoản Google mới vẫn yêu cầu đồng ý các phiên bản Terms/Privacy đang cấu hình; tài khoản hiện hữu được liên kết theo email Google đã xác minh mà không thay đổi mật khẩu hoặc hồ sơ.

Migration `016_auth_account_lifecycle` bổ sung trạng thái xác minh email và các bảng token/Google/legal acceptance, đồng thời đánh dấu tài khoản hiện hữu đã xác minh để giữ tương thích. Sao lưu database trước khi triển khai migration. Migrator hiện chỉ tự chạy `up`; khôi phục bản sao lưu trước migration là phương án rollback an toàn. `down` có thể xóa dữ liệu lifecycle mới và không được chạy nếu chưa chấp nhận mất dữ liệu đó.

> Tuyệt đối không commit file `.env` hoặc database `data/*.db` lên GitHub.

## 7. Hướng dẫn chạy dự án

Database SQLite tại `data/studyhub.db` được tự động khởi tạo cùng migration và dữ liệu nền khi ứng dụng khởi động.

- Chạy chế độ phát triển (tự động reload với nodemon):
  ```bash
  npm run dev
  ```
- Chạy chế độ chuẩn:
  ```bash
  npm start
  ```
- Khởi tạo/cập nhật database thủ công:
  ```bash
  npm run db:init
  ```

Truy cập `http://localhost:3000` (hoặc `http://localhost:3000/health` để kiểm tra health check).

## 8. Hướng dẫn chạy kiểm thử

- Chạy Unit Test (Vitest):
  ```bash
  npm test
  ```
- Chạy E2E Test (Playwright):
  ```bash
  npm run test:e2e
  ```
- Chạy toàn bộ Unit + E2E Test:
  ```bash
  npm run test:all
  ```

Xem tài liệu kiểm thử và kết quả thực tế tại [docs/TESTING.md](docs/TESTING.md).

## 9. Cấu trúc thư mục

```text
StudyHub/
├── src/
│   ├── config/          # Cấu hình môi trường (dotenv)
│   ├── database/        # Kết nối SQLite, migrations, seeds, migrator
│   ├── controllers/     # Xử lý request/response
│   ├── middlewares/     # Error handler, auth/validation (các giai đoạn sau)
│   ├── models/          # Truy vấn dữ liệu (các giai đoạn sau)
│   ├── routes/          # Định tuyến Express
│   ├── services/        # Business logic (các giai đoạn sau)
│   ├── validators/      # Kiểm tra dữ liệu đầu vào (các giai đoạn sau)
│   ├── utils/           # Tiện ích dùng chung
│   ├── views/           # EJS templates (layouts, partials, public, auth, portals)
│   └── app.js           # Express app factory & entry point
├── public/              # Tài nguyên tĩnh (css, js, images, icons, fonts, uploads)
├── data/                # Chứa file SQLite local (ignored trong Git)
├── tests/
│   ├── unit/            # Unit & integration tests (Vitest)
│   └── e2e/             # End-to-end tests (Playwright)
├── docs/                # Tài liệu dự án & báo cáo thực tập
├── .env.example
├── .gitignore
├── package.json
├── playwright.config.js
├── vitest.config.js
└── README.md
```

## 10. Quy trình đóng góp

- Nhánh `main`: phiên bản ổn định (không push trực tiếp).
- Nhánh `develop`: nhánh tích hợp chính.
- Nhánh `feature/*`, `fix/*`: tạo từ `develop`, kiểm thử đầy đủ trước khi tạo Pull Request vào `develop`.
- Prefix commit chuẩn: `feat:`, `fix:`, `ui:`, `test:`, `docs:`, `refactor:`, `chore:`.

Xem chi tiết tại [docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md).

## 11. Thông tin nhóm phát triển

- **Quy mô nhóm:** 2 thành viên.
- **Định hướng phân công ban đầu:**
  - Thành viên 1 (Backend): Cơ sở dữ liệu, Express.js, Routes, Authentication, Authorization, Business Logic, Services, API, AI Integration, bảo mật.
  - Thành viên 2 (Frontend): UI/UX, EJS, HTML/CSS/JS, Public Website, Learner/Lecturer/Admin Portal UI, Responsive Design.
- Theo dõi đóng góp chi tiết tại [docs/TEAM_CONTRIBUTIONS.md](docs/TEAM_CONTRIBUTIONS.md).
