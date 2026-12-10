# Tài liệu Kiểm thử (TESTING)

## 1. Công cụ kiểm thử

- **Unit & Integration Testing:** Vitest (`vitest.config.js`), thư mục `tests/unit/`, sử dụng SQLite `:memory:` hoặc thư mục tạm của hệ điều hành (không đụng tới `data/studyhub.db`).
- **End-to-End Testing:** Playwright (`playwright.config.js`), thư mục `tests/e2e/`, sử dụng database test tách biệt `data/studyhub.e2e.db` trên cổng `3100` và kiểm thử trên 3 viewport:
  - Desktop: `1440×900` (`desktop-chromium`)
  - Tablet: `768×1024` (`tablet-chromium`)
  - Mobile: `390×844` (`mobile-chromium`)

## 2. Cách chạy kiểm thử

```bash
# Chạy Unit Test (Vitest)
npm test

# Chạy E2E Test (Playwright)
npm run test:e2e

# Chạy E2E với giao diện Playwright UI
npm run test:e2e:ui

# Chạy toàn bộ Unit + E2E Test
npm run test:all
```

*(Lưu ý trên Windows PowerShell: nếu Execution Policy chặn `npm.ps1`, dùng `npm.cmd test`, `npm.cmd run test:e2e`, `npm.cmd run test:all`).*

## 3. Kết quả kiểm thử thực tế — Giai đoạn 0

### 3.1. Lần chạy `npm run test:all` (sau chỉnh sửa cuối cùng)

#### Vitest (`tests/unit/`)
| File | Test case | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|
| `config.test.js` | Resolve relative `DB_PATH` và `PORT` | Trả về đường dẫn tuyệt đối hợp lệ | Pass (2 tests) | **PASS** |
| `config.test.js` | Giữ nguyên `:memory:` cho DB test | `dbPath === ':memory:'` | Pass | **PASS** |
| `database.test.js` | Tự tạo DB, chạy migration `001` và seed `001` | Có file DB, đủ 3 roles (`learner`, `lecturer`, `admin`) và 2 tiers (`free`, `premium`) | Pass | **PASS** |
| `database.test.js` | Chạy lại init không ghi đè dữ liệu hiện có | `appliedMigrations = []`, dữ liệu tùy chỉnh giữ nguyên | Pass | **PASS** |
| `database.test.js` | Kiểm tra Foreign Key & Unique email trên `users` | Ném lỗi khi `role_id` không tồn tại hoặc trùng `email` | Pass | **PASS** |
| `app.test.js` | Render trang chủ `/` từ dữ liệu SQLite | HTTP 200, hiển thị StudyHub và dữ liệu roles từ DB | Pass | **PASS** |
| `app.test.js` | Endpoint `/api/health` | HTTP 200, `status: "ok"`, `database.connected: true` | Pass | **PASS** |
| `app.test.js` | Route không tồn tại | HTTP 404 JSON cho `/api/*`, HTTP 404 HTML cho trang web | Pass | **PASS** |

- **Tổng Vitest:** 3 test files passed, 8 tests passed (813ms).

#### Playwright (`tests/e2e/smoke.spec.js`)
| Viewport | Test case | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|
| Desktop (`1440×900`) | Trang chủ `/` render, dữ liệu DB, không tràn ngang, 0 lỗi console | Pass | Pass (196ms) | **PASS** |
| Desktop (`1440×900`) | `/health` trả HTTP 200 và xác nhận SQLite kết nối | Pass | Pass (16ms) | **PASS** |
| Desktop (`1440×900`) | Route 404 và link quay về trang chủ | Pass | Pass (1.7s) | **PASS** |
| Tablet (`768×1024`) | 3 test cases tương ứng | Pass | Pass (186ms / 16ms / 622ms) | **PASS** |
| Mobile (`390×844`) | 3 test cases tương ứng | Pass | Pass (177ms / 15ms / 630ms) | **PASS** |

- **Tổng Playwright:** 9 passed (5.9s).

## 4. Lỗi phát hiện và cách khắc phục trong Giai đoạn 0

1. **PowerShell Execution Policy chặn `npm` (`npm.ps1`):** Sử dụng `npm.cmd` / `npx.cmd` khi chạy trong PowerShell; ghi nhận lưu ý trong `README.md` và `docs/TESTING.md`.
2. **Vitest v3 yêu cầu `import` ESM trong file test:** File test ban đầu dùng `require('vitest')` gây lỗi `Vitest cannot be imported in a CommonJS module using require()`. Đã chuyển các file `tests/unit/*.test.js` sang `import ... from 'vitest'` và test vượt qua toàn bộ.
3. **Playwright `webServer.url` xung đột với proxy môi trường & strict mode locator:**
   - Khi có biến môi trường `http_proxy`, `webServer.url` nhận phản hồi giả từ proxy và báo port đã bị chiếm. Đã chuyển sang cấu hình `port: 3100` để kiểm tra TCP trực tiếp.
   - `getByText('Kết nối tri thức, kiến tạo hành trình học tập.')` khớp 2 phần tử (subtitle và footer). Đã thêm `{ exact: true }` trong `smoke.spec.js`.
   - Bổ sung `server.closeAllConnections()` trong `src/app.js` để đóng HTTP keep-alive socket nhanh khi tắt server.
