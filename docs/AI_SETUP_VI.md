# Hướng dẫn cấu hình StudyHub AI

StudyHub gửi câu hỏi từ backend đến một dịch vụ AI tương thích với API chat completions. API key chỉ nằm ở máy chủ trong file `.env`; không gửi key trong tin nhắn, không đưa vào mã frontend và không commit file `.env` lên GitHub.

## Các khái niệm

- **API** là giao diện để ứng dụng gửi yêu cầu đến dịch vụ AI và nhận câu trả lời.
- **API key** là thông tin bí mật chứng minh quyền gọi dịch vụ. Nhà cung cấp có thể giới hạn hoặc tính phí theo tài khoản và mức sử dụng.
- **Base URL** là địa chỉ API gốc của nhà cung cấp. StudyHub tự thêm đường dẫn `/chat/completions`.
- **Model** là mô hình xử lý câu hỏi. Cần chọn model hỗ trợ chat completions; model embedding chỉ tạo vector để tìm kiếm và không trả lời hội thoại.
- **Provider** là nơi cung cấp API. `openai-compatible` là adapter giao thức trong StudyHub, không có nghĩa phải dùng dịch vụ OpenAI.

## Tạo API key với OpenRouter

1. Đăng nhập hoặc tạo tài khoản tại [OpenRouter](https://openrouter.ai/).
2. Tạo key trong trang [Keys](https://openrouter.ai/settings/keys), rồi sao chép key ngay lúc tạo nếu giao diện chỉ hiển thị một lần.
3. Chọn model chat từ [danh sách model miễn phí](https://openrouter.ai/models?max_price=0). Có thể bắt đầu với router `openrouter/free`; router chọn trong số model miễn phí có sẵn nên khả năng và tình trạng phục vụ có thể thay đổi.
4. Model đã chọn trước đó `nvidia/nemotron-3.5-embed-1b:free` là model embedding, không phải model chat. Hãy dùng model chat để chatbot có thể phản hồi.

> “Free” không đảm bảo quota, tốc độ hoặc khả năng phục vụ cố định. Hãy kiểm tra giá và giới hạn hiện tại trên trang model/tài khoản của OpenRouter. Không bật nạp tiền nếu bạn chỉ muốn thử miễn phí.

## Điền cấu hình

Mở `.env` trong thư mục gốc dự án và đặt các dòng sau. Thay `DÁN_KEY_CỦA_BẠN` bằng key mới; không gửi key cho người khác hoặc dán vào cuộc trò chuyện.

```dotenv
AI_PROVIDER=openai-compatible
AI_BASE_URL=https://openrouter.ai/api/v1
AI_MODEL=openrouter/free
AI_API_KEY=DÁN_KEY_CỦA_BẠN
AI_TIMEOUT_MS=60000
```

Giữ `.env` ở máy cá nhân. File `.env.example` chỉ là mẫu công khai và không chứa key.

## Khởi động và kiểm tra

1. Lưu `.env`.
2. Dừng tiến trình hiện tại bằng `Ctrl+C`.
3. Khởi động lại trong PowerShell:

```powershell
npm.cmd run dev
```

4. Đăng nhập StudyHub, mở **AI Workspace** (`/ai/workspace`), tạo cuộc trò chuyện và gửi một câu hỏi không nhạy cảm.
5. Trang sẽ báo chưa cấu hình nếu thiếu thông tin cần thiết. Admin có nút **Kiểm tra kết nối** để gửi một yêu cầu thử; endpoint trạng thái `/ai/workspace/status` chỉ trả provider/model và trạng thái, không trả key.

## Khi gặp lỗi

- **Thiếu API key:** kiểm tra `AI_API_KEY` trong `.env`, không đặt dấu nháy thừa hoặc khoảng trắng ở đầu/cuối.
- **401/403:** key sai, bị thu hồi hoặc tài khoản không có quyền dùng model.
- **404:** sai model hoặc endpoint. Giữ Base URL là `https://openrouter.ai/api/v1` và kiểm tra tên model.
- **429:** đã chạm giới hạn của StudyHub hoặc nhà cung cấp; chờ rồi thử lại. Hạn mức OpenRouter thay đổi theo tài khoản và thời điểm.
- **Timeout/không kết nối:** kiểm tra mạng, trạng thái dịch vụ, URL HTTPS và thử tăng `AI_TIMEOUT_MS` (tối đa 120000).
- Xem thông báo trong giao diện và terminal đang chạy ứng dụng. Log không cần và không nên chứa API key.

## Đổi provider hoặc model

Với provider tương thích OpenAI, chỉ cần thay `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` trong `.env`, sau đó khởi động lại ứng dụng. Endpoint từ xa bắt buộc dùng HTTPS. Endpoint local như `http://localhost:8080/v1` được chấp nhận để chạy model tự host; nhà cung cấp local có thể không cần key. StudyHub chưa tự kiểm tra mọi khác biệt riêng của từng provider, vì vậy hãy xác nhận provider hỗ trợ `POST /chat/completions` và định dạng phản hồi OpenAI-compatible.

## Bảo mật

- Không gửi API key vào chat, ticket hoặc ảnh chụp màn hình.
- Không commit `.env`, không đưa key vào JavaScript, HTML, URL, Local Storage hay session trình duyệt.
- Nếu key từng bị lộ, thu hồi key đó tại nhà cung cấp và tạo key mới.
- Tránh gửi mật khẩu, thông tin cá nhân hoặc dữ liệu nhạy cảm cho chatbot.
