import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';

import { User } from '../users/entities/users.entity';
import { AuthActivity } from './entities/auth-activity.entity';

import { AuthenticationService } from './authentication.service';
import { AuthenticationController } from './authentication.controller';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [
    // AuthenticationService, User ve AuthActivity repository'lerini
    // kullanacağı için bu entity'leri modüle tanıtıyoruz.
    TypeOrmModule.forFeature([User, AuthActivity]),

    // JWT üretme ve doğrulama altyapısı. secret, .env'de JWT_SECRET
    // tanımlı değilse geliştirme için sabit bir değere düşer.
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'dev-secret-key',

      signOptions: {
        expiresIn: '1h',
      },
    }),
  ],

  providers: [
    AuthenticationService,

    // JwtAuthGuard'ı GLOBAL guard yapıyoruz — her istekte otomatik çalışır.
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },

    // RolesGuard da global. Sıralama önemli: JwtAuthGuard önce çalışıp
    // request.user'ı doldurmalı, RolesGuard ondan sonra o bilgiyi okumalı.
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],

  controllers: [AuthenticationController],
})
export class AuthenticationModule {}
