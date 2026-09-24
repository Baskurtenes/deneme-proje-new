import { IsNotEmpty, IsString } from 'class-validator';

// POST /categories isteğinin body'sinin şekli.
export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  name!: string;
}
