import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';

import { AuthenticationService } from './authentication.service';
import { AuthActivity } from './entities/auth-activity.entity';
import { User } from '../users/entities/users.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { SendgridEmailProvider } from '../mail/providers/sendgrid-email.provider';

describe('AuthenticationService.login', () => {
  let service: AuthenticationService;

  const userRepository = { findOne: jest.fn() };
  const authActivityRepository = {
    create: jest.fn((data: Partial<AuthActivity>) => data),
    save: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    // Gerçek bcrypt ile hash'lenmiş bir şifre: login'in compare adımı gerçekten
    // çalışsın diye.
    userRepository.findOne.mockResolvedValue({
      id: 1,
      email: 'deniz@test.com',
      role: UserRole.USER,
      password: await bcrypt.hash('dogru-sifre', 10),
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthenticationService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        {
          provide: getRepositoryToken(AuthActivity),
          useValue: authActivityRepository,
        },
        {
          provide: JwtService,
          useValue: { signAsync: jest.fn().mockResolvedValue('test-token') },
        },
        { provide: SendgridEmailProvider, useValue: { send: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(AuthenticationService);
  });

  it('doğru şifreyle token döner ve LOGIN kaydı tutulur', async () => {
    const result = await service.login({
      email: 'deniz@test.com',
      password: 'dogru-sifre',
    });

    expect(result.accessToken).toBe('test-token');
    expect(authActivityRepository.save).toHaveBeenCalled();
  });

  it('yanlış şifre 401 Unauthorized verir', async () => {
    await expect(
      service.login({ email: 'deniz@test.com', password: 'yanlis' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('olmayan kullanıcı da aynı 401 i verir (hangi e-postaların kayıtlı olduğu sızmaz)', async () => {
    userRepository.findOne.mockResolvedValue(null);

    await expect(
      service.login({ email: 'yok@test.com', password: 'x' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
