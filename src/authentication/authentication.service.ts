import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { randomBytes, createHash } from 'crypto';

import { User } from '../users/entities/users.entity';
import { LoginDto } from './dto/login.dto';
import { AuthActivity } from './entities/auth-activity.entity';
import { AuthActionType } from './enums/auth-action-type.enum';
import { SendgridEmailProvider } from '../mail/providers/sendgrid-email.provider';
import { hashPassword, isPasswordCorrect } from '../common/password';
import { getAppUrl } from '../common/app-url';

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

const FORGOT_PASSWORD_MESSAGE =
  'E-posta adresin kayıtlıysa, şifre sıfırlama linki gönderildi.';

@Injectable()
export class AuthenticationService {
  private readonly logger = new Logger(AuthenticationService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AuthActivity)
    private readonly authActivityRepository: Repository<AuthActivity>,
    private readonly jwtService: JwtService,
    private readonly sendgridEmailProvider: SendgridEmailProvider,
  ) {}

  async login(body: LoginDto): Promise<{ accessToken: string }> {
    const user = await this.userRepository.findOne({
      where: { email: body.email },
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

    const passwordMatches = await isPasswordCorrect(
      body.password,
      user.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Email veya şifre yanlış');
    }

    const accessToken = await this.jwtService.signAsync({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    await this.recordAuthActivity(user.id, AuthActionType.LOGIN);

    return { accessToken };
  }

  async logout(userId: number): Promise<{ message: string }> {
    await this.recordAuthActivity(userId, AuthActionType.LOGOUT);

    return { message: 'Çıkış yapıldı' };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOneBy({ email });

    if (!user) {
      return { message: FORGOT_PASSWORD_MESSAGE };
    }

    const rawToken = await this.saveNewResetToken(user.id);

    await this.sendResetMail(user.email, rawToken);

    return { message: FORGOT_PASSWORD_MESSAGE };
  }

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const hashedToken = this.hashResetToken(token);

    const user = await this.userRepository.findOne({
      where: { passwordResetToken: hashedToken },
      select: {
        id: true,
        passwordResetToken: true,
        passwordResetExpiresAt: true,
      },
    });

    if (!user || this.isResetTokenExpired(user.passwordResetExpiresAt)) {
      throw new BadRequestException('Link geçersiz veya süresi dolmuş');
    }

    const hashedPassword = await hashPassword(newPassword);

    await this.userRepository.update(user.id, {
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpiresAt: null,
    });

    return { message: 'Şifren başarıyla güncellendi' };
  }

  private async saveNewResetToken(userId: number): Promise<string> {
    const rawToken = randomBytes(32).toString('hex');
    const hashedToken = this.hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await this.userRepository.update(userId, {
      passwordResetToken: hashedToken,
      passwordResetExpiresAt: expiresAt,
    });

    return rawToken;
  }

  private async sendResetMail(email: string, rawToken: string): Promise<void> {
    const resetLink = `${getAppUrl()}/reset-password.html?token=${rawToken}`;

    try {
      await this.sendgridEmailProvider.send(
        email,
        'Teknoloji Gündem - Şifre Sıfırlama',
        `Şifreni sıfırlamak için aşağıdaki linke tıkla (30 dakika geçerlidir):\n\n${resetLink}\n\nBu isteği sen yapmadıysan bu maili yok sayabilirsin.`,
      );
    } catch (error) {
      this.logger.error('Şifre sıfırlama maili gönderilemedi', error);
    }
  }

  private hashResetToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private isResetTokenExpired(expiresAt: Date | null | undefined): boolean {
    if (!expiresAt) {
      return true;
    }

    return expiresAt < new Date();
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
