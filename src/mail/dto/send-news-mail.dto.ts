import { IsArray, IsInt, IsOptional } from 'class-validator';

export class SendNewsMailDto {
  @IsInt()
  newsId!: number;

  // Boş/yok ise tüm kullanıcılara gönderilir.
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  userIds?: number[];
}
