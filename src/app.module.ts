import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';
import { ClientIpThrottlerGuard } from './common/guards/client-ip-throttler.guard';
import { ImagesModule } from './images/images.module';
import { UsersModule } from './users/users.module';
import { NewsModule } from './news/news.module';
import { CategoriesModule } from './categories/categories.module';
import { AuthenticationModule } from './authentication/authentication.module';
import { UserActionsModule } from './user-actions/user-actions.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { LikesModule } from './likes/likes.module';
import { CommentsModule } from './comments/comments.module';
import { AdminStatsModule } from './admin-stats/admin-stats.module';
import { TagsModule } from './tags/tags.module';
import { MailModule } from './mail/mail.module';
import { MarketDataModule } from './market-data/market-data.module';

@Module({
  imports: [
    // Lokalde .env yoksa bu değerler aynen eskisi gibi çalışır (localhost
    // Postgres container'ı). Canlıda bu değerler gerçek veritabanı
    // bilgilerini içeren environment variable'lardan gelir.
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USERNAME ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_NAME ?? 'deneme_proje_new',
      autoLoadEntities: true,
      synchronize: true,
      // Neon gibi bulut Postgres sağlayıcıları SSL zorunlu kılıyor; lokal
      // Postgres container'ında SSL yok, bu yüzden varsayılan false.
      ssl:
        process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    }),

    UsersModule,
    NewsModule,
    CategoriesModule,
    AuthenticationModule,
    UserActionsModule,
    SubscriptionsModule,
    LikesModule,
    CommentsModule,
    AdminStatsModule,
    TagsModule,
    MailModule,
    MarketDataModule,
    ImagesModule,

    // Genel istek sınırı: aynı IP'den dakikada en fazla 120 API isteği.
    // Giriş gibi hassas uçlar @Throttle ile kendi daha sıkı sınırlarını koyar.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),

    // Frontend dosyalarını sunar. renderPath '/': index.html sadece ana
    // adrese döner; varsayılan ayar bilinmeyen HER adrese index.html döndüğü
    // için yanlış yazılmış bir API adresi bile 404 yerine 200 alıyordu.
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      renderPath: '/',
    }),
  ],
  controllers: [],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ClientIpThrottlerGuard,
    },
  ],
})
export class AppModule {}
