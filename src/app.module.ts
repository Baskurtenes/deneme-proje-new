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
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USERNAME ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_NAME ?? 'deneme_proje_new',
      autoLoadEntities: true,
      synchronize: true,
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

    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),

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
