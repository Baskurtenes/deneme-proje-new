import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected getTracker(request: Request): Promise<string> {
    const cloudflareIp = request.headers['cf-connecting-ip'];

    return Promise.resolve(
      typeof cloudflareIp === 'string' ? cloudflareIp : (request.ip ?? ''),
    );
  }
}
