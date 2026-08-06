1. trong file main cần có:
- tạo Logger Pino (khởi tạo sớm để log mọi lỗi)
- xử lý env (lấy ConfigService)
- tạo Cookie Parser (middleware phân tích cookie)
- tạo CORS (bảo mật origin)
- tạo Global Pipes (ValidationPipe - xử lý DTO)
- tạo API Versioning / Global Prefix (cấu hình /api và /v1)
- tạo throttler (chống spam)
- tạo filter (bắt lỗi chung trả về client)

2. Tạo Logger Pino
- **Các file cần tạo/chỉnh sửa:**
  - `src/config/logger/logger.module.ts`: File chính để cấu hình module `nestjs-pino`.
  - `src/app.module.ts`: Import `PinoLoggerModule` vừa tạo để sử dụng trên toàn app.
  - `src/main.ts`: Đăng ký thay thế logger mặc định bằng Pino.
- **Logic xử lý:**
  - Trong module, sử dụng phương thức `forRootAsync` để lấy được `ConfigService` (nhằm kiểm tra môi trường chạy là DEV hay PROD).
  - Cấu hình format log: Nếu là `development` thì dùng `pino-pretty` để làm đẹp log (màu sắc, hiển thị một dòng). Nếu là `production` thì giữ nguyên format JSON để dễ lưu trữ vào các hệ thống quản lý log (như ELK, Datadog).
  - Cấu hình bắt vết request (`genReqId`): Tự động tạo hoặc lấy ra ID (`x-request-id` / `correlation-id`) gắn vào mỗi request để dễ dàng trace luồng gọi API sau này.
  - Cấu hình che giấu thông tin nhạy cảm (`redact`): Ẩn các trường như mật khẩu, header authorization, cookies... thay bằng chuỗi `[REDACTED]` để bảo mật hệ thống.
  - Trong `main.ts`, bật `bufferLogs: true` khi khởi tạo `NestFactory` để giữ lại log cho đến khi Pino sẵn sàng, sau đó gọi `app.useLogger(...)` để chính thức áp dụng.

3. Xử lý env (lấy ConfigService)
- **Các file cần tạo/chỉnh sửa:**
  - `src/config/env.validation.ts`: Định nghĩa schema kiểm tra tính hợp lệ của các biến môi trường bằng thư viện (ví dụ như `zod`).
  - `src/config/app.config.ts`: Khai báo namespace riêng cho cấu hình chung (app) bằng `registerAs` của NestJS, trích xuất và biến đổi (parse) dữ liệu từ `process.env`.
  - `src/app.module.ts`: Khởi tạo `ConfigModule.forRoot(...)`.
- **Logic xử lý:**
  - Tạo schema validation: Định nghĩa chặt chẽ các biến môi trường bắt buộc (như PORT, DATABASE_URL...), ép kiểu số/chuỗi và gắn giá trị mặc định. Khi ứng dụng vừa khởi động, nếu `.env` bị thiếu hoặc sai kiểu, quá trình validate sẽ báo lỗi và chặn ứng dụng chạy tiếp. Điều này giúp tránh lỗi tiềm ẩn khi ứng dụng đang chạy.
  - Đóng gói các config (`registerAs`): Gom nhóm các biến `.env` liên quan lại với nhau (ví dụ `appConfig`, `throttlerConfig`) thay vì gọi trực tiếp `process.env` lộn xộn trong code. Các module khác có thể dễ dàng gọi các config nhóm này ra để dùng.
  - Tại `AppModule`, nạp file `.env` tùy theo biến môi trường `NODE_ENV` (ví dụ chạy `.env.dev` hoặc `.env.prod`), thiết lập `ConfigModule` thành global (`isGlobal: true`) để mọi module khác đều dùng được `ConfigService` mà không cần import lại, và đưa validation schema lẫn các nhóm config vào để quản lý tập trung.

4. Tạo Cookie Parser & CORS (Bảo mật origin)
- **Các file cần tạo/chỉnh sửa:**
  - `src/bootstrap/setup-app.ts`: Nơi chứa logic khai báo các middleware cấu hình đầu vào.
  - `src/main.ts`: Gọi hàm `setUpApp(...)`.
- **Logic xử lý:**
  - **Cookie Parser:** Gắn middleware `cookieParser()` để phân tích chuỗi cookie mã hóa từ client gửi lên thành một JSON object (`req.cookies`), giúp server đọc session/token dễ dàng.
  - **CORS:** Dùng `app.enableCors(...)`. Hàm này sẽ kiểm tra `origin` (nguồn gốc request) xem có nằm trong danh sách `allowList` được đọc từ biến môi trường không. Nếu không, trả về false và dùng logger cảnh báo. Đồng thời khai báo các `methods` (GET, POST...) và `allowedHeaders` được phép gửi lên. Phải bật `credentials: true` để cho phép đính kèm cookie.

5. Tạo Global Pipes (ValidationPipe - Xử lý DTO)
- **Các file cần tạo/chỉnh sửa:**
  - `src/bootstrap/setup-app.ts`: Gắn global pipe vào instance app.
- **Logic xử lý:**
  - Gọi `app.useGlobalPipes(new ValidationPipe(...))`. Cấu hình tự động chuyển đổi JSON raw từ request thành các object thực thụ của class DTO (`transform: true`, `enableImplicitConversion: true`).
  - Tự động lọc bỏ các trường dư thừa mà hacker/client cố tình nhét vào nhưng không có trong khai báo DTO (`whitelist: true`).
  - Nếu cần chặt chẽ hơn, chặn ngay lập tức và ném lỗi HTTP 400 nếu client gửi thừa trường (`forbidNonWhitelisted: true`).

6. Tạo API Versioning / Global Prefix
- **Các file cần tạo/chỉnh sửa:**
  - `src/bootstrap/setup-app.ts`: Cấu hình prefix và versioning.
- **Logic xử lý:**
  - Gắn tiền tố `/api` cho mọi request thông qua `app.setGlobalPrefix('api')`.
  - Bật tính năng versioning dựa trên URL (`type: VersioningType.URI`) và thiết lập mặc định là version `1`. Khi đó mọi API sẽ có dạng `/api/v1/...`, giúp dễ dàng ra mắt các version mới sau này (như v2) mà không phá vỡ ứng dụng client cũ.

7. Tạo Throttler (Chống spam)
- **Các file cần tạo/chỉnh sửa:**
  - `src/config/throttler/throttler.module.ts`: Khai báo module.
  - `src/app.module.ts`: Đăng ký Global Guard.
- **Logic xử lý:**
  - Đọc cấu hình giới hạn (như `limit: 60` request mỗi `ttl: 1000` ms) từ ConfigService trong module bất đồng bộ `forRootAsync`.
  - Thay vì đặt guard lẻ tẻ ở từng controller, khai báo `APP_GUARD` trỏ đến `ThrottlerGuard` ngay bên trong mảng providers của `AppModule`. Nó sẽ tự động kích hoạt trên toàn bộ router để chặn các luồng request quá nhanh, phòng chống DDOS hoặc spam API.

8. Tạo Filter (Bắt lỗi chung trả về client)
- **Các file cần tạo/chỉnh sửa:**
  - `src/core/filters/all-exceptions.filter.ts`: Chứa logic bắt và biến đổi lỗi.
  - `src/share/helpers/api-error-respoonse.ts`: Các hàm phụ trợ (helper) xây dựng format lỗi chuẩn.
  - `src/app.module.ts`: Đăng ký Global Filter.
- **Logic xử lý:**
  - Tạo lớp kế thừa `ExceptionFilter` với `@Catch()`, nghĩa là nó sẽ bắt mọi exception xảy ra trong app.
  - Trích xuất `request` và `response` từ `ArgumentsHost`, đồng thời lấy ra `requestId` để tiện theo dõi.
  - **Lỗi hệ thống biết trước (`HttpException`):** Xử lý parse cái body lỗi từ DTO hoặc controller (vd: lỗi 400 Bad Request, 404 Not Found) và build lại thành một khối JSON chuẩn hóa thông qua helper (có mã lỗi, message rõ ràng).
  - **Lỗi không mong muốn (`Unknown Exception`):** (VD: chết database, code null reference). Dùng `PinoLogger` ghi lại thông tin chi tiết vào server (kèm stack trace để debug), nhưng trả về cho client lỗi `500 Internal Server Error` chung chung để không làm lộ cấu trúc hệ thống. Cuối cùng đăng ký nó qua `APP_FILTER`.