import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { LikesService } from './likes.service';
import { Like } from './entities/like.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { UserActionsService } from '../user-actions/user-actions.service';

describe('LikesService.like', () => {
  let service: LikesService;

  const likeRepository = {
    findOne: jest.fn(),
    create: jest.fn((data: Partial<Like>) => data),
    save: jest.fn(),
    count: jest.fn().mockResolvedValue(1),
  };
  const newsRepository = { findOneBy: jest.fn() };
  const userActionsService = { create: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    newsRepository.findOneBy.mockResolvedValue({ id: 10 });

    const moduleRef = await Test.createTestingModule({
      providers: [
        LikesService,
        { provide: getRepositoryToken(Like), useValue: likeRepository },
        {
          provide: getRepositoryToken(User),
          useValue: { findOneBy: jest.fn().mockResolvedValue({ id: 1 }) },
        },
        { provide: getRepositoryToken(NewsArticle), useValue: newsRepository },
        { provide: UserActionsService, useValue: userActionsService },
      ],
    }).compile();

    service = moduleRef.get(LikesService);
  });

  it('beğeniyi kaydeder, LIKE aktivitesi yazar ve güncel sayıyı döner', async () => {
    likeRepository.findOne.mockResolvedValue(null);

    const result = await service.like(10, 1);

    expect(likeRepository.save).toHaveBeenCalled();
    expect(userActionsService.create).toHaveBeenCalled();
    expect(result).toEqual({ likeCount: 1 });
  });

  it('aynı haberi ikinci kez beğenmek 409 Conflict verir', async () => {
    likeRepository.findOne.mockResolvedValue({ id: 5 });

    await expect(service.like(10, 1)).rejects.toThrow(ConflictException);
    expect(likeRepository.save).not.toHaveBeenCalled();
  });

  it('yayında olmayan (bulunamayan) haber 404 verir', async () => {
    newsRepository.findOneBy.mockResolvedValue(null);

    await expect(service.like(10, 1)).rejects.toThrow(NotFoundException);
  });
});
