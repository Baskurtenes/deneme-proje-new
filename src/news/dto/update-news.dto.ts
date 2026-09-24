import { IsOptional, IsString } from 'class-validator';

// PATCH /news/:id isteğinin body'sinin şekli. İkisi de opsiyonel,
// sadece değiştirilmek istenen alan gönderilir.
export class UpdateNewsDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  body?: string;
}
