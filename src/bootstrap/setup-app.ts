import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';
import { APP_CONFIG } from 'src/config/app.config';

export function setUpApp(
  app: NestExpressApplication,
  logger: Logger,
  config: ConfigService,
) {
  app.use(cookieParser()); // vì lúc này cookie vẫn chỉ là 1 chuỗi ký tự nên lúc này cần chuyển chuỗi thành oject

  // Lấy cấu hình ứng dụng từ ConfigService (dựa vào key APP_CONFIG).
  // getOrThrow sẽ ném lỗi và dừng app nếu không tìm thấy cấu hình này.
  // <{ corsOrigin: string[] }> định nghĩa kiểu dữ liệu trả về để TypeScript hiểu có thuộc tính corsOrigin.
  const appCfg = config.getOrThrow<{ corsOrigin: string[] }>(APP_CONFIG);
  const allowList = appCfg.corsOrigin;

  // Kể từ dòng này, chính thức thay thế logger mặc định của NestJS bằng pino logger

  // Middleware phân tích chuỗi cookie từ Header và chuyển nó thành JSON Object (req.cookies)
  app.enableCors({
    origin: (requestOrigin: string, callback) => {
      if (!requestOrigin) {
        callback(null, true);
        return;
      }
      if (allowList.includes(requestOrigin)) {
        callback(null, true);
        return;
      }

      logger.warn(
        `CORS: blocked request from origin "${requestOrigin}" (not in allowList)`,
      );
      callback(null, false);
    },
    methods: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'X-Request-With',
    ],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // Tự động chuyển Plain Object thành DTO Instance.
      transformOptions: { enableImplicitConversion: true }, // Tự động ép kiểu ngầm định (VD: chuỗi "2" thành số 2 nếu DTO yêu cầu number).
      whitelist: true, // Tự động xóa bỏ các field lạ không định nghĩa trong DTO.
      forbidNonWhitelisted: true, // Chặn đứng request và báo lỗi 400 nếu client cố tình gửi field lạ lên.
    }),
  );

  // api versioning
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.enableShutdownHooks();
}
