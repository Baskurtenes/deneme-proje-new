import { IsNotEmpty, IsString } from 'class-validator';
import { IsInt } from 'class-validator';

export class CreateNewDto {
  @IsNotEmpty()
  @IsString()
  title!: string;

  @IsNotEmpty()
  @IsString()
  body!: string;

  @IsNotEmpty()
  @IsInt()
  authorId!: number;

  @IsNotEmpty()
  @IsInt()
  categoryId!: number;
}
