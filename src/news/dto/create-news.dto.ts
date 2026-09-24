import { IsInt, IsNotEmpty, IsString } from 'class-validator';

// POST /news isteğinin body'sinin şekli.
// Dikkat: burada "authorId" YOK — yazar bilgisi client'tan alınmıyor,
// news.controller.ts'te @CurrentUser ile JWT'den alınıyor.
export class CreateNewsDto {
  @IsNotEmpty()
  @IsString()
  title!: string;

  @IsNotEmpty()
  @IsString()
  body!: string;

  @IsNotEmpty()
  @IsInt()
  categoryId!: number;
}
