import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';

import { User } from '../users/entities/users.entity';
import { AuthActivity } from './entities/auth-activity.entity';
import { MailModule } from '../mail/mail.module';

import { AuthenticationService } from './authentication.service';
import { AuthenticationController } from './authentication.controller';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, AuthActivity]),
    MailModule,

    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'dev-secret-key',

      signOptions: {
        expiresIn: '1h',
      },
    }),
  ],

  providers: [
    AuthenticationService,

    // APP_GUARD sayesinde her controller'a ayrı ayrı @UseGuards eklemiyoruz.
    // Önce JWT kullanıcıyı doğrular, sonra RolesGuard gerekiyorsa rolü kontrol eder.
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },

    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],

  controllers: [AuthenticationController],
})
export class AuthenticationModule {}
