import { timingSafeEqual } from 'crypto';

export function verifyInternalSecret(
  provided: string | undefined | null,
  expected: string | undefined | null,
): boolean {
  // TODO: [Luyện tập]
  // 1. Trim khoảng trắng thừa của provided và expected
  // 2. Kiểm tra nếu một trong hai giá trị rỗng/falsy -> return false
  // 3. Chuyển chuỗi sang Buffer (utf8)
  // 4. So sánh độ dài byte của 2 Buffer, nếu khác -> return false
  // 5. Sử dụng timingSafeEqual() để so sánh và trả về kết quả
  const received = provided.trim();
  const configured = expected.trim();
  if (!received || !configured) return false;
  const receivedBuf = Buffer.from(received, 'utf-8');
  const configuredBuf = Buffer.from(configured, 'utf-8');
  if(!receivedBuf.length || !configuredBuf.length) return false;
  return timingSafeEqual(receivedBuf,configuredBuf);
}
