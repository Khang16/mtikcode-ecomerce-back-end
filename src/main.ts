import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { APP_CONFIG } from './config/app.config';
import { setUpApp } from './bootstrap/setup-app';
import { NestExpressApplication } from '@nestjs/platform-express';
import { setupSwagger } from './bootstrap/setup-swagger';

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
  setupSwagger(app);
  const port = appCfg.port;
  await app.listen(port);
  logger.log(`Application is running on port: ${port}`);
  logger.log(`Swagger document available: http://localhost:${port}/docs`);
}
void bootstrap().catch((error) => {
  console.log('Bootstrap failed:', error);
  process.exit(1);
});
