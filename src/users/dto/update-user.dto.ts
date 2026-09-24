import { IsString, IsEmail, IsOptional, MinLength } from 'class-validator';

// PATCH /users/:id isteğinin body'sinin şekli.
// Hepsi opsiyonel (@IsOptional) çünkü kullanıcı sadece değiştirmek
// istediği alan(lar)ı göndersin, hepsini tekrar göndermek zorunda kalmasın.
export class UpdateUserDto {
  @IsString()
  @IsOptional()
  firstName?: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsString()
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;
}
