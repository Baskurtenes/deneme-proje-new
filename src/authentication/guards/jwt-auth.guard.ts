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

type RequestWithUser = Request & { user?: JwtPayload };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.isPublicRoute(context);

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    const authorization = request.headers.authorization;

    if (isPublic) {
      await this.attachUserIfTokenIsValid(request, authorization);

      return true;
    }

    request.user = await this.verifyTokenOrThrow(authorization);

    return true;
  }

  private isPublicRoute(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    return Boolean(isPublic);
  }

  private async attachUserIfTokenIsValid(
    request: RequestWithUser,
    authorization: string | undefined,
  ): Promise<void> {
    const hasBearerToken = authorization?.startsWith('Bearer ');

    if (!authorization || !hasBearerToken) {
      return;
    }

    const token = authorization.split(' ')[1];

    try {
      request.user = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      return;
    }
  }

  private async verifyTokenOrThrow(
    authorization: string | undefined,
  ): Promise<JwtPayload> {
    if (!authorization) {
      throw new UnauthorizedException('Access token bulunamadı');
    }

    const [tokenType, token] = authorization.split(' ');

    if (tokenType !== 'Bearer' || !token) {
      throw new UnauthorizedException('Geçersiz authorization header');
    }

    try {
      return await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException(
        'Geçersiz veya süresi dolmuş access token',
      );
    }
  }
}
