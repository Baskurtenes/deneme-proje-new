import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from '../users/entities/users.entity';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthenticationService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    private jwtService: JwtService,
  ) {}

  async login(body: LoginDto) {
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

    return {
      accessToken,
    };
  }
}
