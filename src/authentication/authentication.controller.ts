import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { AuthenticationService } from './authentication.service';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

// Giriş ve şifre uçlarında genel sınırdan çok daha sıkı bir istek sınırı var:
// aynı IP'den dakikada birkaç deneme. Böylece şifre tahmin etmeye çalışan
// (brute force) biri ya da birine sürekli mail yağdırmak isteyen biri durur.
@ApiTags('authentication')
@Controller('authentication')
export class AuthenticationController {
  constructor(private authenticationService: AuthenticationService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  login(@Body() body: LoginDto): Promise<{ accessToken: string }> {
    return this.authenticationService.login(body);
  }

  @Post('logout')
  logout(@CurrentUser('userId') userId: number): Promise<{ message: string }> {
    return this.authenticationService.logout(userId);
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('forgot-password')
  forgotPassword(
    @Body() body: ForgotPasswordDto,
  ): Promise<{ message: string }> {
    return this.authenticationService.forgotPassword(body.email);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('reset-password')
  resetPassword(@Body() body: ResetPasswordDto): Promise<{ message: string }> {
    return this.authenticationService.resetPassword(
      body.token,
      body.newPassword,
    );
  }
}
