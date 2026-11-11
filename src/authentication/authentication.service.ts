import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'crypto';

import { User } from '../users/entities/users.entity';
import { LoginDto } from './dto/login.dto';
import { AuthActivity } from './entities/auth-activity.entity';
import { AuthActionType } from './enums/auth-action-type.enum';
import { SendgridEmailProvider } from '../mail/providers/sendgrid-email.provider';

// Şifre sıfırlama linki bu süre boyunca geçerli.
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class AuthenticationService {
  private readonly logger = new Logger(AuthenticationService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(AuthActivity)
    private authActivityRepository: Repository<AuthActivity>,

    private jwtService: JwtService,

    private sendgridEmailProvider: SendgridEmailProvider,
  ) {}

  async login(body: LoginDto): Promise<{ accessToken: string }> {
    const user = await this.userRepository.findOne({
      where: {
        email: body.email,
      },
      select: {
        id: true,
        email: true,
        password: true,
        role: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Email veya şifre yanlış');
    }

    const passwordCorrect = await bcrypt.compare(body.password, user.password);

    if (!passwordCorrect) {
      throw new UnauthorizedException('Email veya şifre yanlış');
    }

    const accessToken = await this.jwtService.signAsync({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    await this.recordAuthActivity(user.id, AuthActionType.LOGIN);

    return {
      accessToken,
    };
  }

  async logout(userId: number): Promise<{ message: string }> {
    await this.recordAuthActivity(userId, AuthActionType.LOGOUT);

    return {
      message: 'Çıkış yapıldı',
    };
  }

  // Güvenlik: kullanıcı kayıtlı olsun ya da olmasın hep aynı genel mesajı
  // döneriz — aksi halde cevaptan hangi e-postaların sistemde olduğu anlaşılır
  // (user enumeration). Token veritabanında hash'lenmiş halde tutulur, mailde
  // giden linkte ise hash'lenmemiş orijinal token olur.
  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOneBy({ email });

    if (user) {
      const rawToken = randomBytes(32).toString('hex');
      const hashedToken = createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

      await this.userRepository.update(user.id, {
        passwordResetToken: hashedToken,
        passwordResetExpiresAt: expiresAt,
      });

      const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
      const resetLink = `${appUrl}/reset-password.html?token=${rawToken}`;

      try {
        await this.sendgridEmailProvider.send(
          user.email,
          'Teknoloji Gündem - Şifre Sıfırlama',
          `Şifreni sıfırlamak için aşağıdaki linke tıkla (30 dakika geçerlidir):\n\n${resetLink}\n\nBu isteği sen yapmadıysan bu maili yok sayabilirsin.`,
        );
      } catch (error) {
        // Mail servisi geçici olarak çökse bile kullanıcıya aynı genel mesajı
        // döneriz — sadece sunucu loguna yazılır.
        this.logger.error('Şifre sıfırlama maili gönderilemedi', error);
      }
    }

    return {
      message: 'E-posta adresin kayıtlıysa, şifre sıfırlama linki gönderildi.',
    };
  }

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const hashedToken = createHash('sha256').update(token).digest('hex');

    const user = await this.userRepository.findOne({
      where: { passwordResetToken: hashedToken },
      select: {
        id: true,
        passwordResetToken: true,
        passwordResetExpiresAt: true,
      },
    });

    if (
      !user ||
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt < new Date()
    ) {
      throw new BadRequestException('Link geçersiz veya süresi dolmuş');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.userRepository.update(user.id, {
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpiresAt: null,
    });

    return { message: 'Şifren başarıyla güncellendi' };
  }

  private async recordAuthActivity(
    userId: number,
    actionType: AuthActionType,
  ): Promise<AuthActivity> {
    const activity = this.authActivityRepository.create({
      user: { id: userId },
      actionType,
    });

    return this.authActivityRepository.save(activity);
  }
}
