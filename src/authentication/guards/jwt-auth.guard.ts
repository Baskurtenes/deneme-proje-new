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

// Bu guard, korumaya çalıştığımız her isteğin önüne "bekçi" olarak geçer.
// authentication.module.ts'te APP_GUARD olarak kaydedildiği için, NestJS
// her istekte otomatik olarak canActivate() metodunu çağırır. true dönerse
// istek Controller'a devam eder, hata fırlatırsak istek orada durur.
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext) {
    // ADIM 1: Bu endpoint'in üzerinde @Public() etiketi var mı diye bakıyoruz.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // @Public() varsa (örn. login), token kontrolü yapmadan direkt izin veriyoruz.
    if (isPublic) {
      return true;
    }

    // ADIM 2: Gerçek HTTP request nesnesini alıyoruz (Authorization header burada).
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const authorization = request.headers.authorization;

    // Header hiç yoksa, kullanıcı hiç token göndermemiş demektir.
    if (!authorization) {
      throw new UnauthorizedException('Access token bulunamadı');
    }

    // ADIM 3: Header "Bearer <token>" formatında geliyor, ikiye ayırıyoruz.
    const [tokenType, token] = authorization.split(' ');

    if (tokenType !== 'Bearer' || !token) {
      throw new UnauthorizedException('Geçersiz authorization header');
    }

    // ADIM 4: Token'ın secret ile imzalandığını doğruluyoruz (sahte/süresi geçmiş mi?).
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);

      // Token geçerliyse, içindeki kullanıcı bilgisini request'in üzerine
      // "not" olarak bırakıyoruz. Bundan sonra RolesGuard ve Controller
      // bu bilgiyi request.user üzerinden okuyabilir (@CurrentUser bunu okur).
      request.user = payload;
    } catch {
      throw new UnauthorizedException(
        'Geçersiz veya süresi dolmuş access token',
      );
    }

    // ADIM 5: Her şey yolunda, isteğin devam etmesine izin veriyoruz.
    return true;
  }
}
