import { Body, Controller, Post } from '@nestjs/common';

import { AuthenticationService } from './authentication.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

@Controller('authentication')
export class AuthenticationController {
  constructor(private authenticationService: AuthenticationService) {}

  @Public()
  @Post('login')
  login(@Body() body: LoginDto): Promise<{ accessToken: string }> {
    return this.authenticationService.login(body);
  }

  @Post('logout')
  logout(@CurrentUser('userId') userId: number): Promise<{ message: string }> {
    return this.authenticationService.logout(userId);
  }
}
