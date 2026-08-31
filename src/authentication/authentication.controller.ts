import { Body, Controller, Post, Res } from '@nestjs/common';
import type { Response } from 'express';

import { AuthenticationService } from './authentication.service';
import { LoginDto } from './dto/login.dto';

@Controller('authentication')
export class AuthenticationController {
  constructor(private authenticationService: AuthenticationService) {}

  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authenticationService.login(body);

    response.cookie('access_token', result.token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 1000,
    });

    return {
      message: 'Login başarılı',
    };
  }
}
