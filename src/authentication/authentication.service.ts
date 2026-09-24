import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from '../users/entities/users.entity';
import { LoginDto } from './dto/login.dto';
import { AuthActivity } from './entities/auth-activity.entity';
import { AuthActionType } from './enums/auth-action-type.enum';

@Injectable()
export class AuthenticationService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(AuthActivity)
    private authActivityRepository: Repository<AuthActivity>,

    private jwtService: JwtService,
  ) {}

  async login(body: LoginDto) {
    // Kullanıcıyı email ile buluyoruz. select: password normalde
    // gizli (users.entity.ts'te select: false), burada özellikle açıyoruz
    // çünkü karşılaştırma yapacağız.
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

    // Client'ın gönderdiği düz metin şifreyi, database'deki bcrypt hash'i
    // ile karşılaştırıyoruz (şifre asla geri "çözülmez", sadece karşılaştırılır).
    const passwordCorrect = await bcrypt.compare(body.password, user.password);

    if (!passwordCorrect) {
      throw new UnauthorizedException('Email veya şifre yanlış');
    }

    // Email ve şifre doğruysa, kullanıcı bilgisini içine gömerek bir JWT üretiyoruz.
    const accessToken = await this.jwtService.signAsync({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Giriş başarılı olduğunda otomatik bir LOGIN kaydı oluşturuyoruz.
    await this.recordAuthActivity(user.id, AuthActionType.LOGIN);

    return {
      accessToken,
    };
  }

  async logout(userId: number) {
    // Not: Bu, JWT'yi gerçekten geçersiz kılmaz (JWT stateless çalışır).
    // Sadece "kullanıcı çıkış yaptı" diye bir log kaydı tutuyoruz.
    await this.recordAuthActivity(userId, AuthActionType.LOGOUT);

    return {
      message: 'Çıkış yapıldı',
    };
  }

  // login() ve logout() tarafından ortak kullanılan yardımcı metot.
  // userId: { id: userId } şeklinde veriyoruz, çünkü kullanıcıyı tekrar
  // database'den çekmeye gerek yok — TypeORM sadece id'yi foreign key
  // olarak yazmak için bunu yeterli buluyor.
  private async recordAuthActivity(userId: number, actionType: AuthActionType) {
    const activity = this.authActivityRepository.create({
      user: { id: userId },
      actionType,
    });

    return this.authActivityRepository.save(activity);
  }
}
