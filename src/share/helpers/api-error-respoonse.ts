import { HttpStatus } from '@nestjs/common';

export type ApiErrorPayload = {
  success: false;
  statusCode: number;
  message: string;
  error?: string;
  requestId: string;
  path: string;
};

export type ApiErrorContext = {
  requestId: string;
  path: string;
};

export function buildApiErrorPayload(
  statusCode: number,
  message: string | string[],
  error: string | undefined,
  ctx: ApiErrorContext,
): ApiErrorPayload {
  return {
    success: false,
    statusCode: statusCode,
    message: formatClientErrorMessage(message),
    requestId: ctx.requestId,
    path: ctx.path,
  };
}

const formatClientErrorMessage = (message: string | string[]) => {
  if (Array.isArray(message)) {
    return (
      message
        .map((m) => String(m).trim())
        // String() là Ép kiểu phần tử đó về dạng chuỗi (đề phòng trường hợp trong mảng có chứa kiểu số hay object lỗi).
        .filter(Boolean)
        .join(' ')
    );
  }
  return String(message);
};

// Extraxt error and message from response
type NestHttpErrorBody = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};

export function extractFromHttpExceptionBody(
  body: Record<string, unknown> | NestHttpErrorBody,
  fallbackMessage: string,
) {
  const b = body as NestHttpErrorBody;
  const message = b.message !== undefined ? b.message : fallbackMessage;
  const error =
    typeof b.error === 'string' && b.error !== '' ? b.error : undefined;
  return { message, error };
}

export function payloadFromUnknowException(
  exception: unknown,
  ctx: ApiErrorContext,
): ApiErrorPayload {
  const prod = process.env.NODE_ENV === 'production';
  if (exception instanceof Error) {
    return buildApiErrorPayload(
      HttpStatus.INTERNAL_SERVER_ERROR,
      prod ? 'Internal server error' : exception.message,
      'Internal server error',
      ctx,
    );
  }

  return buildApiErrorPayload(
    HttpStatus.INTERNAL_SERVER_ERROR,
    'Internal server error',
    'Internal server error',
    ctx,
  );
}
