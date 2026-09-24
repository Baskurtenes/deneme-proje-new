import { Body, Controller, Post } from '@nestjs/common';

import { AuthenticationService } from './authentication.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

@Controller('authentication')
export class AuthenticationController {
  constructor(private authenticationService: AuthenticationService) {}

  // Login, henüz JWT'si olmayan biri tarafından çağrılmalı, bu yüzden @Public().
  @Public()
  @Post('login')
  login(@Body() body: LoginDto) {
    return this.authenticationService.login(body);
  }

  // Logout'ta @Public() YOK — "kim çıkış yapıyor" bilgisini JWT'den
  // (@CurrentUser) alabilmemiz için geçerli bir token gerekiyor.
  // Body'de gönderilecek bir veri yok, çünkü kimlik zaten token'da.
  @Post('logout')
  logout(@CurrentUser('userId') userId: number) {
    return this.authenticationService.logout(userId);
  }
}
