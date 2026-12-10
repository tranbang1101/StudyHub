# Kiến trúc hệ thống (SYSTEM ARCHITECTURE)

## 1. Ngăn xếp công nghệ đã chốt

- **Runtime:** Node.js LTS
- **Web Framework:** Express.js (CommonJS)
- **View Engine:** EJS + HTML5, CSS3, Vanilla JavaScript
- **Database:** SQLite với driver `better-sqlite3`
- **Session & Security:** `express-session`, `bcryptjs`, `dotenv`
- **Testing:** Vitest (Unit/Integration), Playwright (E2E)

## 2. Mô hình phân lớp ứng dụng

```text
HTTP Request
   │
   ▼
Express Routes (src/routes/)
   │
   ▼
Middlewares (Auth, Role Check, Validation, Error Handler)
   │
   ▼
Controllers (src/controllers/)
   │
   ▼
Services / Models (src/services/, src/models/)
   │
   ▼
SQLite via better-sqlite3 (src/database/connection.js)
```

## 3. Khởi tạo ứng dụng (`src/app.js`)

- `createApp({ config, db })`: Tạo Express app mà chưa bind cổng mạng, giúp Vitest có thể kiểm thử độc lập với database `:memory:` hoặc file tạm.
- `startServer()`: Khởi tạo SQLite qua `initializeDatabase(config.dbPath)`, gắn middleware, nạp route và lắng nghe cổng `PORT` khi chạy trực tiếp `node src/app.js`.
- Tắt header `x-powered-by`, thiết lập cookie session `httpOnly: true`, `sameSite: 'lax'`, `secure: config.isProduction`.
