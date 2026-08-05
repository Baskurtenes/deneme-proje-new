import { IsOptional, IsString } from 'class-validator';

export class UpdateNewDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  body?: string;
}
