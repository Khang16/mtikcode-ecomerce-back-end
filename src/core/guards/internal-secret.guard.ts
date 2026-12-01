import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyInternalSecret } from 'src/share/utils/internal-secret.util';

@Injectable()
export class InternalSecretGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) { }

  canActivate(context: ExecutionContext): boolean {
    // TODO: [Luyện tập]
    // 1. Trích xuất HTTP request từ context
    // 2. Lấy header 'x-internal-secret' (chú ý xử lý nếu header là array)
    // 3. Lấy biến môi trường 'INTERNAL_API_SECRET' từ configService
    // 4. Gọi hàm verifyInternalSecret để đối chiếu
    // 5. Nếu không khớp -> ném UnauthorizedException('Invalid internal secret')
    // 6. Nếu khớp -> return true
    const request = context.switchToHttp().getRequest<Request>();
    const raw = request.headers?.['x-internal-secret'];
    const provided = Array.isArray(raw) ? raw[0] : raw;
    const expected = this.configService.get<string>('INTERNAL_API_SECRET');
    if (!verifyInternalSecret(provided, expected)) {
      throw new UnauthorizedException("Invalid internal secret")
    }
    return true;
  }
}
