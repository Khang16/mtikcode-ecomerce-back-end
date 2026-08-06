# Chat Conversation

Note: _This is purely the output of the chat conversation and does not contain any raw data, codebase snippets, etc. used to generate the output._

### User Input

import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { APP_CONFIG } from './config/app.config';
import { setUpApp } from './bootstrap/setup-app';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  // Khởi tạo app NestJS Tạo ra một instance (thực thể) của ứng dụng NestJS dựa trên module gốc là AppModule. `bufferLogs: true` giúp lưu tạm log khởi động, chờ pino khởi tạo xong mới in ra đồng loạt
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(app.get(Logger));

  // Lấy ConfigService từ hệ thống DI để đọc các biến môi trường (.env)
  const config = app.get(ConfigService);
  const appCfg = config.getOrThrow<{ port: number }>(APP_CONFIG);
  // Lấy pino Logger từ hệ thống DI để ghi log thủ công ở file này (vd: dùng cho log CORS)
  const logger = app.get(Logger);

  // Đọc cấu hình và lấy ra mảng danh sách các domain được phép truy cập server (CORS allow list)
  setUpApp(app, logger, config);
  const port = appCfg.port;
  await app.listen(port);
  logger.log(`Application is running on port: ${port}`);
}
void bootstrap().catch((error) => {
  console.log('Bootstrap failed:', error);
  process.exit(1);
});
 giải thích code 

### Planner Response

Đoạn code bạn cung cấp là file `main.ts` của một ứng dụng NestJS. Đây là điểm bắt đầu (entry point), nơi ứng dụng được khởi tạo và chạy. 

Dưới đây là giải thích chi tiết từng phần của đoạn code:

### 1. Phần Import các module và service
```typescript
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { APP_CONFIG } from './config/app.config';
import { setUpApp } from './bootstrap/setup-app';
import { NestExpressApplication } from '@nestjs/platform-express';
```
* **`ConfigService`, `APP_CONFIG`**: Dùng để đọc các cấu hình của ứng dụng (thường từ file `.env` hoặc file config).
* **`NestFactory`, `NestExpressApplication`**: Là cốt lõi của NestJS dùng để tạo ra phiên bản chạy của ứng dụng dựa trên nền tảng Express.
* **`Logger` (từ `nestjs-pino`)**: Thư viện ghi log hiệu năng cao (Pino) được dùng thay thế cho bộ log mặc định của NestJS.
* **`AppModule`**: Là module gốc, nơi chứa tất cả các module con khác của ứng dụng.
* **`setUpApp`**: Một hàm tự viết (custom) được tách ra ở file riêng nhằm mục đích thiết lập các cấu hình phụ cho app (ví dụ như CORS, Swagger, Validation Pipe, v.v.), giúp file `main.ts` gọn gàng hơn.

### 2. Hàm `bootstrap()` - Khởi tạo ứng dụng
Hàm này chứa logic chính để "bơm" các thiết lập và khởi động server.

```typescript
  // 2.1. Khởi tạo app NestJS
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
```
* Tạo một instance của app dựa trên `AppModule` và khai báo sử dụng nền tảng Express.
* **`bufferLogs: true`**: Rất quan trọng khi dùng logger bên thứ 3 (như Pino). Nó bảo NestJS hãy "tạm giữ" các log lúc khởi động hệ thống lại, đừng in ra vội bằng logger mặc định.

```typescript
  // 2.2. Kích hoạt custom Logger
  app.useLogger(app.get(Logger));
```
* Lấy `Logger` (của Pino) từ hệ thống Dependency Injection (DI) của NestJS và gán nó làm logger chính thức của toàn bộ ứng dụng. Lúc này, các log khởi động bị "tạm giữ" ở bước trên sẽ được tuôn ra đồng loạt thông qua Pino.

```typescript
  // 2.3. Lấy cấu hình môi trường
  const config = app.get(ConfigService);
  const appCfg = config.getOrThrow<{ port: number }>(APP_CONFIG);
  const logger = app.get(Logger);
```
* **`app.get(ConfigService)`**: Lấy service cấu hình để đọc biến môi trường.
* **`config.getOrThrow(...)`**: Lấy ra cụm cấu hình `APP_CONFIG` (phải có chứa thuộc tính `port`). Hàm `getOrThrow` sẽ quăng lỗi và dừng app ngay lập tức nếu thiếu cấu hình này (đây là một best practice để tránh lỗi ẩn giấu lúc runtime).
* Lấy thêm một instance `logger` để tí nữa in ra câu thông báo ở cuối file.

```typescript
  // 2.4. Cấu hình các middleware/thiết lập phụ
  setUpApp(app, logger, config);
```
* Gọi hàm `setUpApp` để thực hiện các thiết lập như CORS, bảo mật, v.v. Việc truyền `app`, `logger`, `config` vào giúp hàm này có đủ công cụ để cấu hình.

```typescript
  // 2.5. Khởi chạy server
  const port = appCfg.port;
  await app.listen(port);
  logger.log(`Application is running on port: ${port}`);
```
* Đọc cổng `port` từ file config.
* `app.listen(port)`: Ra lệnh cho server bắt đầu lắng nghe các request HTTP tới cổng này.
* Ghi log thông báo khởi động thành công.

### 3. Phần chạy hàm và bắt lỗi cấp cao nhất
```typescript
void bootstrap().catch((error) => {
  console.log('Bootstrap failed:', error);
  process.exit(1);
});
```
* `void bootstrap()`: Thực thi hàm `bootstrap()`. Chữ `void` chỉ để báo với trình duyệt lỗi (linter) là "tôi biết hàm này trả về Promise nhưng tôi cố tình không dùng `await` ở đây" (vì đây là tầng ngoài cùng của ứng dụng).
* `.catch(...)`: Nếu có bất kỳ lỗi gì xảy ra trong toàn bộ quá trình khởi động (ví dụ: port bị trùng, không kết nối được database, thiếu biến môi trường...), nó sẽ bắt lại.
* `console.log(...)`: In ra lỗi (ở đây dùng console thuần vì có thể app và logger chưa khởi tạo xong).
* **`process.exit(1)`**: Lệnh cho Node.js chủ động tắt tiến trình (process) với mã lỗi `1` (nghĩa là tắt vì có lỗi, để hệ điều hành hoặc Docker/PM2 biết mà xử lý/khởi động lại).

**Tóm lại:** Đây là một file `main.ts` được viết rất chuẩn mực của NestJS. Nó áp dụng các best practice như: sử dụng logger chuyên dụng (Pino), tách biệt file cấu hình (`setUpApp`), kiểm tra chặt chẽ biến môi trường (`getOrThrow`), và xử lý lỗi crash app gọn gàng.