// TODO: [Luyện tập] Import các validator cần thiết từ 'class-validator'
// Ví dụ: IsEmail, IsString, IsUrl, MaxLength

import {
  IsEmail,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SendAuthEmailDto {
  // TODO: [Luyện tập]
  // 1. Validate 'to' là email hợp lệ, độ dài tối đa 320 ký tự
  @IsEmail()
  @MaxLength(320)
  to: string;

  // TODO: [Luyện tập]
  // 2. Validate 'name' là chuỗi, độ dài tối đa 250 ký tự
  @IsString()
  @MaxLength(255)
  @MinLength(1)
  name: string;

  // TODO: [Luyện tập]
  // 3. Validate 'url' là URL hợp lệ (require_tld: false), độ dài tối đa 2048 ký tự
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  url: string;
}
