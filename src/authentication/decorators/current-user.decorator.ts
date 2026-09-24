import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import { JwtPayload } from '../interfaces/jwt-payload.interface';

// JwtAuthGuard, doğruladığı token'ın içeriğini (payload) request.user'a yazıyor.
// Bu decorator, controller'larda o bilgiyi kolayca okumamızı sağlıyor.
//
// Kullanımı:
//   @CurrentUser()          -> tüm payload'ı verir: { userId, email, role }
//   @CurrentUser('userId')  -> sadece userId alanını verir
export const CurrentUser = createParamDecorator(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const user = request.user;

    // Belirli bir alan istenmişse (örn. 'userId'), sadece onu döndürüyoruz.
    if (data) {
      return user?.[data];
    }

    // Alan belirtilmemişse tüm kullanıcı bilgisini döndürüyoruz.
    return user;
  },
);
