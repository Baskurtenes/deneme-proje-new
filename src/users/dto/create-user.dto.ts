import { IsEmail, IsString, IsNotEmpty, MinLength } from 'class-validator';

// POST /users (kayıt) isteğinin body'sinin şekli.
// Dikkat: burada "role" alanı yok — kullanıcı kendi rolünü seçemez,
// yeni kayıtlar her zaman users.entity.ts'teki default değerle (USER) açılır.
export class CreateUserDto {
  @IsNotEmpty()
  @IsString()
  firstName!: string;

  @IsNotEmpty()
  @IsString()
  lastName!: string;

  @IsNotEmpty()
  @IsString()
  @IsEmail()
  email!: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  password!: string;
}
