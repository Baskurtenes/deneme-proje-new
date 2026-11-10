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
