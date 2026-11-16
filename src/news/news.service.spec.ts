import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { NewsService } from './news.service';
import { NewsArticle } from './entities/news.entity';
import { NewsStatus } from './enums/news-status.enum';
import { User } from '../users/entities/users.entity';
import { Category } from '../categories/entities/category.entity';
import { UserRole } from '../users/enums/user-role.enum';
import { UserActionsService } from '../user-actions/user-actions.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { LikesService } from '../likes/likes.service';
import { CommentsService } from '../comments/comments.service';
import { TagsService } from '../tags/tags.service';
import { ImagesService } from '../images/images.service';

// NewsService'in iş kurallarını test eder. Veritabanı yerine sahte (mock)
// repository'ler kullanılıyor: testler hızlı çalışır ve Postgres gerektirmez.

const author = {
  id: 1,
  firstName: 'Deniz',
  lastName: 'Kaya',
  email: 'deniz@test.com',
  role: UserRole.USER,
} as User;

const category = { id: 1, name: 'Yapay Zeka' } as Category;

function buildNews(overrides: Partial<NewsArticle> = {}): NewsArticle {
  return {
    id: 10,
    title: 'Bir haber',
    slug: 'bir-haber-10',
    body: 'Haber metni',
    isPremium: false,
    status: NewsStatus.PUBLISHED,
    coverImageUrl: null,
    createdAt: new Date(),
    author,
    category,
    tags: [],
    ...overrides,
  };
}

describe('NewsService', () => {
  let service: NewsService;

  const newsRepository = {
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    find: jest.fn(),
    create: jest.fn((data: Partial<NewsArticle>) => data),
    merge: jest.fn((news: NewsArticle, fields: Partial<NewsArticle>) =>
      Object.assign(news, fields),
    ),
    save: jest.fn((news: NewsArticle) => Promise.resolve({ ...news, id: 10 })),
    update: jest.fn(),
  };
  const userRepository = { findOneBy: jest.fn() };
  const categoryRepository = { findOneBy: jest.fn() };
  const userActionsService = {
    create: jest.fn(),
    countReadsForNews: jest.fn().mockResolvedValue(0),
  };
  const subscriptionsService = { hasActivePremiumAccess: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        NewsService,
        { provide: getRepositoryToken(NewsArticle), useValue: newsRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(Category), useValue: categoryRepository },
        { provide: UserActionsService, useValue: userActionsService },
        { provide: SubscriptionsService, useValue: subscriptionsService },
        {
          provide: LikesService,
          useValue: { countForNews: jest.fn().mockResolvedValue(0) },
        },
        {
          provide: CommentsService,
          useValue: { countForNews: jest.fn().mockResolvedValue(0) },
        },
        {
          provide: TagsService,
          useValue: {
            findForNews: jest.fn().mockResolvedValue([]),
            findOrCreateMany: jest.fn().mockResolvedValue([]),
          },
        },
        { provide: ImagesService, useValue: { removeByUrl: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(NewsService);
  });

  describe('create', () => {
    const body = { title: 'Yeni haber', body: 'Metin', categoryId: 1 };

    beforeEach(() => {
      userRepository.findOneBy.mockResolvedValue(author);
      categoryRepository.findOneBy.mockResolvedValue(category);
      newsRepository.findOneBy.mockResolvedValue(null); // başlık boşta
    });

    it('normal kullanıcının haberi editör onayına düşer (PENDING)', async () => {
      const result = await service.create(body, author.id, UserRole.USER);

      expect(result.status).toBe(NewsStatus.PENDING);
    });

    it("admin'in haberi direkt yayına çıkar (PUBLISHED)", async () => {
      const result = await service.create(body, author.id, UserRole.ADMIN);

      expect(result.status).toBe(NewsStatus.PUBLISHED);
    });

    it('slug başlıktan ve id den üretilir', async () => {
      const result = await service.create(body, author.id, UserRole.USER);

      expect(result.slug).toBe('yeni-haber-10');
    });

    it('aynı başlıkla ikinci haber 409 Conflict verir', async () => {
      newsRepository.findOneBy.mockResolvedValue(buildNews());

      await expect(
        service.create(body, author.id, UserRole.USER),
      ).rejects.toThrow(ConflictException);
    });

    it('cevapta yazarın e-postası bulunmaz', async () => {
      const result = await service.create(body, author.id, UserRole.USER);

      expect(result.author).not.toHaveProperty('email');
    });
  });

  describe('update', () => {
    it('başkasının haberini güncellemek 403 Forbidden verir', async () => {
      newsRepository.findOne.mockResolvedValue(buildNews());

      await expect(
        service.update(10, { body: 'x' }, 99, UserRole.USER),
      ).rejects.toThrow(ForbiddenException);
    });

    it('admin başkasının haberini güncelleyebilir ve haber yayında kalır', async () => {
      newsRepository.findOne.mockResolvedValue(buildNews());

      const result = await service.update(
        10,
        { body: 'x' },
        99,
        UserRole.ADMIN,
      );

      expect(result.status).toBe(NewsStatus.PUBLISHED);
    });

    it('yazar yayındaki haberini düzenlerse haber tekrar onaya düşer', async () => {
      newsRepository.findOne.mockResolvedValue(buildNews());

      const result = await service.update(
        10,
        { body: 'x' },
        author.id,
        UserRole.USER,
      );

      expect(result.status).toBe(NewsStatus.PENDING);
    });
  });

  describe('findOneForReader', () => {
    const guest = undefined;
    const owner = {
      userId: author.id,
      email: author.email,
      role: UserRole.USER,
    };
    const stranger = { userId: 99, email: 'x@test.com', role: UserRole.USER };

    it('onay bekleyen haber misafire 404 döner', async () => {
      newsRepository.findOne.mockResolvedValue(
        buildNews({ status: NewsStatus.PENDING }),
      );

      await expect(service.findOneForReader(10, guest)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('onay bekleyen haberini yazarı görebilir', async () => {
      newsRepository.findOne.mockResolvedValue(
        buildNews({ status: NewsStatus.PENDING }),
      );

      const result = await service.findOneForReader(10, owner);

      expect(result.id).toBe(10);
    });

    it('premium haber aboneliği olmayana 403 döner', async () => {
      newsRepository.findOne.mockResolvedValue(buildNews({ isPremium: true }));
      subscriptionsService.hasActivePremiumAccess.mockResolvedValue(false);

      await expect(service.findOneForReader(10, stranger)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('premium haber aboneye açılır ve okunma kaydı tutulur', async () => {
      newsRepository.findOne.mockResolvedValue(buildNews({ isPremium: true }));
      subscriptionsService.hasActivePremiumAccess.mockResolvedValue(true);

      await service.findOneForReader(10, stranger);

      expect(userActionsService.create).toHaveBeenCalled();
    });

    it('misafirin okuması kayıt altına alınmaz', async () => {
      newsRepository.findOne.mockResolvedValue(buildNews());

      await service.findOneForReader(10, guest);

      expect(userActionsService.create).not.toHaveBeenCalled();
    });
  });
});
