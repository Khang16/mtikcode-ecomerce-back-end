# Giải thích Folder Throttler trong Config

Thư mục `src/config/throttler` chứa toàn bộ cấu hình và module liên quan đến tính năng **Rate Limiting (Throttling - Giới hạn tần suất gửi yêu cầu)** trong ứng dụng NestJS. 

Tính năng này bảo vệ server khỏi các cuộc tấn công spam API, brute-force, hoặc các cuộc tấn công từ chối dịch vụ (DDoS) bằng cách giới hạn số lượng request tối đa từ một Client (hoặc một địa chỉ IP) trong một khoảng thời gian nhất định.

---

## 1. Cấu trúc thư mục

Thư mục này gồm 2 file chính:
* `throttler.config.ts`: Chịu trách nhiệm đọc và tổ chức cấu hình từ biến môi trường.
* `throttler.module.ts`: Chịu trách nhiệm khởi tạo `ThrottlerModule` của NestJS và kết nối cấu hình từ `throttler.config.ts`.

---

## 2. Chi tiết hoạt động của từng file

### a. `throttler.config.ts`
File này sử dụng hàm `registerAs` của `@nestjs/config` để định nghĩa và đăng ký namespace `'throttler'`:

```typescript
import { registerAs } from '@nestjs/config';

export const THROTTLER_CONFIG = 'throttler';

export default registerAs(THROTTLER_CONFIG, () => ({
  ttl: parseInt(process.env.THROTTLER_TTL_MS ?? '1000', 10),
  limit: parseInt(process.env.THROTTLER_LIMIT ?? '60', 10),
}));
```

* **`ttl` (Time-To-Live)**: Là kích thước của "cửa sổ thời gian" giám sát request (tính bằng mili-giây). Nếu không cấu hình biến môi trường `THROTTLER_TTL_MS`, giá trị mặc định là `1000`ms (1 giây).
* **`limit`**: Số lượng request tối đa một IP được phép thực hiện trong khoảng thời gian `ttl`. Nếu vượt quá giới hạn này, server sẽ chặn và trả về lỗi `429 Too Many Requests`. Nếu không cấu hình biến môi trường `THROTTLER_LIMIT`, giá trị mặc định là `60` request.

### b. `throttler.module.ts`
File này khởi tạo `AppThrottlerModule` để bọc lại `ThrottlerModule` gốc của `@nestjs/throttler` một cách bất đồng bộ (`forRootAsync`):

```typescript
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { THROTTLER_CONFIG } from './throttler.config';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      // ConfigService đọc ttl, limit từ biến môi trường thông qua throttler.config.ts
      useFactory: (config: ConfigService) => {
        const cfg = config.getOrThrow<{ ttl: number; limit: number }>(
          // getOrThrow sẽ ném lỗi ngay khi khởi động ứng dụng nếu cấu hình bị thiếu/lỗi
          THROTTLER_CONFIG,
        );
        return {
          throttlers: [
            {
              name: 'default',
              ttl: cfg.ttl,
              limit: cfg.limit,
            },
          ],
        };
      },
    }),
  ],
  exports: [ThrottlerModule], // Export để các module khác sử dụng
})
export class AppThrottlerModule {}
```

* **`getOrThrow`**: Đảm bảo an toàn cấu hình. Nếu cấu hình không được định nghĩa đúng, ứng dụng sẽ báo lỗi ngay lập tức lúc khởi động thay vì chạy với hành vi lỗi tiềm ẩn.
* **`exports: [ThrottlerModule]`**: Cho phép bất kỳ module nào khi import `AppThrottlerModule` đều có quyền truy cập vào các decorator của Throttler (như `@Throttle()`) và guard bảo vệ.

---

## 3. Cách sử dụng trong Project

### Bước 1: Import vào `AppModule`
Để kích hoạt cấu hình này, `AppThrottlerModule` cần được import vào `app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { AppThrottlerModule } from './config/throttler/throttler.module';

@Module({
  imports: [
    AppThrottlerModule,
    // ... các module khác
  ],
})
export class AppModule {}
```

### Bước 2: Áp dụng Guard bảo vệ
Thông thường, để áp dụng giới hạn này toàn cục (cho tất cả các API route), chúng ta có thể đăng ký `ThrottlerGuard` trong `AppModule` hoặc áp dụng trực tiếp cho từng Controller/Route mong muốn.

**Ví dụ áp dụng toàn cục (Global Guard):**
```typescript
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';

@Module({
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
```

**Ví dụ áp dụng cục bộ cho một Controller hoặc Route cụ thể:**
```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('users')
@UseGuards(ThrottlerGuard) // Kích hoạt Throttler cho tất cả route trong controller này
export class UsersController {
  
  @Get()
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // Ghi đè cấu hình: Chỉ cho phép tối đa 10 request/phút cho route này
  findAll() {
    return 'Danh sách người dùng';
  }
}
```
