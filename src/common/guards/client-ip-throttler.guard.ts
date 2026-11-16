import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

// İstek sınırını kullanıcının gerçek IP adresine göre sayar.
// Canlıda istekler Cloudflare üzerinden geldiği için req.ip herkes için aynı
// (Cloudflare'in) adres olur; o zaman tüm ziyaretçiler tek kişi sayılırdı.
// Cloudflare gerçek adresi "cf-connecting-ip" başlığında iletiyor.
@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected getTracker(request: Request): Promise<string> {
    const cloudflareIp = request.headers['cf-connecting-ip'];

    return Promise.resolve(
      typeof cloudflareIp === 'string' ? cloudflareIp : (request.ip ?? ''),
    );
  }
}
