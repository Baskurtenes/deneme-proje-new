import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { UserRole } from '../../users/enums/user-role.enum';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { ROLES_KEY } from '../decorators/roles.decorator';

// Bu guard, JwtAuthGuard'dan SONRA çalışır (authentication.module.ts'te bu
// sırayla kaydedildi). Yani buraya geldiğimizde request.user zaten doludur.
// Görevi: "kullanıcının rolü bu endpoint'e girmeye yetiyor mu?" sorusuna bakmak.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    // ADIM 1: Endpoint'in üzerinde @Roles(...) etiketi var mı, varsa hangi roller?
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // @Roles(...) hiç kullanılmamışsa, bu endpoint için özel bir rol şartı
    // yok demektir — JWT'si geçerli olan herkes girebilir.
    if (!requiredRoles) {
      return true;
    }

    // ADIM 2: JwtAuthGuard'ın request.user'a bıraktığı kullanıcı bilgisini okuyoruz.
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const user = request.user;

    // Buraya normalde JwtAuthGuard'dan geçmeden gelinmez, ama garanti olsun diye kontrol.
    if (!user) {
      return false;
    }

    // ADIM 3: Kullanıcının rolü, endpoint'in izin verdiği roller listesinde mi?
    // false dönerse NestJS otomatik olarak 403 Forbidden verir (JwtAuthGuard'daki
    // 401'den farkı: burada kimlik biliniyor, sadece yetkisi yok).
    return requiredRoles.includes(user.role);
  }
}
