import { Body, Controller, Post } from '@nestjs/common';

import { AuthenticationService } from './authentication.service';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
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

  @Public()
  @Post('forgot-password')
  forgotPassword(
    @Body() body: ForgotPasswordDto,
  ): Promise<{ message: string }> {
    return this.authenticationService.forgotPassword(body.email);
  }

  @Public()
  @Post('reset-password')
  resetPassword(@Body() body: ResetPasswordDto): Promise<{ message: string }> {
    return this.authenticationService.resetPassword(
      body.token,
      body.newPassword,
    );
  }
}
