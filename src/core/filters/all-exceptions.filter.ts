import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import {
  buildApiErrorPayload,
  extractFromHttpExceptionBody,
  payloadFromUnknowException,
} from 'src/share/helpers/api-error-respoonse';
import { CORRELATION_ID_HEADER } from 'src/core/middewares/correlation-id.middleware';

@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(AllExceptionsFilter.name);
  }
  catch(exception: unknown, host: ArgumentsHost) {
    //ArgumentsHost cho phép truy cập ngữ cảnh hiện tại

    if (host.getType() !== 'http') return;
    const httpCtx = host.switchToHttp();
    const req = httpCtx.getRequest<Request>();
    const res = httpCtx.getResponse<Response>();
    /**
     * const httpCtx = host.switchToHttp(); 
     * => có nghĩa là "Tôi đang xử lý request HTTP, hãy cho tôi các object liên quan đến HTTP."
     * Minh họa
        const httpCtx = host.switchToHttp();

        sẽ trả về một object gần giống:

        {
          getRequest(),
          getResponse(),
          getNext(),
        }
     */

    const ctx = {
      requestId:
        (req.headers[CORRELATION_ID_HEADER || 'x-request-id'] as string) ?? '',
      path: req.url,
    };

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const rawErrorResponse = exception.getResponse();

      if (typeof rawErrorResponse === 'string') {
        // todo: Build error payload
        res
          .status(statusCode)
          .json(
            buildApiErrorPayload(statusCode, rawErrorResponse, undefined, ctx),
          );
        return;
      }

      // todo: extract error from body
      const { message, error } = extractFromHttpExceptionBody(
        rawErrorResponse,
        exception.message,
      );

      res
        .status(statusCode)
        .json(buildApiErrorPayload(statusCode, message, error, ctx));
      return;
      // todo: build error payload
    }

    this.logger.error({
      msg: 'unhandled.exception',
      requestId: ctx.requestId,
      path: ctx.path,
      error:
        exception instanceof Error ? exception.message : 'Unknown Exception',
      stack: exception instanceof Error ? exception.stack : undefined,
      // stack dùng để thông tin lỗi ở dòng nào, hàm nào gọi hàm nào dẫn tối chỗ sập
    });

    const payload = payloadFromUnknowException(exception, ctx);
    res.status(payload.statusCode).json(payload);
    return;
  }
}
