import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

// POST /authentication/login isteğinin body'sinin şekli.
// ValidationPipe (main.ts'te global tanımlı), bu kurallara uymayan
// isteği controller'a hiç göndermeden 400 Bad Request ile reddeder.
export class LoginDto {
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}
