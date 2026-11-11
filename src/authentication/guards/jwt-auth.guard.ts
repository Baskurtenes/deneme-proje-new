import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const authorization = request.headers.authorization;

    if (isPublic) {
      // Herkese açık bir route'ta token yoksa misafir olarak devam eder;
      // token varsa (ör. giriş yapmış bir kullanıcı haber okuyorsa) yine de
      // decode edilir ki request.user dolsun (okuma logu, kişiselleştirme vb.
      // çalışmaya devam etsin). Geçersiz/süresi dolmuş token public route'ta
      // hataya değil, sessizce misafir davranışına düşer.
      if (authorization?.startsWith('Bearer ')) {
        try {
          request.user = await this.jwtService.verifyAsync<JwtPayload>(
            authorization.split(' ')[1],
          );
        } catch {
          // misafir gibi devam et
        }
      }

      return true;
    }

    if (!authorization) {
      throw new UnauthorizedException('Access token bulunamadı');
    }

    const [tokenType, token] = authorization.split(' ');

    if (tokenType !== 'Bearer' || !token) {
      throw new UnauthorizedException('Geçersiz authorization header');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);

      request.user = payload;
    } catch {
      throw new UnauthorizedException(
        'Geçersiz veya süresi dolmuş access token',
      );
    }

    return true;
  }
}
