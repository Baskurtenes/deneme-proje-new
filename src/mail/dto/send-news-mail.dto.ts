import { IsArray, IsInt, IsOptional } from 'class-validator';

export class SendNewsMailDto {
  @IsInt()
  newsId!: number;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  userIds?: number[];
}
