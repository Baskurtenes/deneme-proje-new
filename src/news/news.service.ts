import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FindOptionsOrder,
  FindOptionsWhere,
  ILike,
  In,
  Repository,
} from 'typeorm';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';

import { NewsArticle } from './entities/news.entity';
import { COVER_IMAGE_UPLOAD_DIR } from './cover-image.multer-options';
import { User } from '../users/entities/users.entity';
import { Category } from '../categories/entities/category.entity';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { UserActionsService } from '../user-actions/user-actions.service';
import { ActionType } from '../user-actions/enums/action-type.enum';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { LikesService } from '../likes/likes.service';
import { CommentsService } from '../comments/comments.service';
import { TagsService } from '../tags/tags.service';
import { UserRole } from '../users/enums/user-role.enum';

export interface FindAllNewsOptions {
  page?: number;
  limit?: number;
  sort?: 'newest' | 'oldest';
  categoryId?: number;
  authorId?: number;
  search?: string;
}

export interface PaginatedNews {
  data: NewsWithCounts[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NewsWithCounts extends NewsArticle {
  likeCount: number;
  commentCount: number;
  viewCount: number;
}

@Injectable()
export class NewsService {
  constructor(
    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

    private userActionsService: UserActionsService,

    private subscriptionsService: SubscriptionsService,

    private likesService: LikesService,

    private commentsService: CommentsService,

    private tagsService: TagsService,
  ) {}

  async findAll(options: FindAllNewsOptions): Promise<PaginatedNews> {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 10;

    const baseWhere: FindOptionsWhere<NewsArticle> = {};

    if (options.categoryId) {
      baseWhere.category = { id: options.categoryId };
    }

    if (options.authorId) {
      baseWhere.author = { id: options.authorId };
    }

    let where: FindOptionsWhere<NewsArticle> | FindOptionsWhere<NewsArticle>[] =
      baseWhere;

    if (options.search) {
      // Etiket adı eşleşmesi ayrı, küçük bir ön-sorguyla bulunuyor; tags'i
      // doğrudan bu (sayfalanmış) sorguya join etmek ManyToMany + take/skip
      // yüzünden satırları çoğaltıp yanlış sonuç verebilirdi.
      const tagNewsIds = await this.tagsService.findNewsIdsMatching(
        options.search,
      );

      where = [
        { ...baseWhere, title: ILike(`%${options.search}%`) },
        { ...baseWhere, body: ILike(`%${options.search}%`) },
        ...(tagNewsIds.length > 0
          ? [{ ...baseWhere, id: In(tagNewsIds) }]
          : []),
      ];
    }

    const order: FindOptionsOrder<NewsArticle> = {
      createdAt: options.sort === 'oldest' ? 'ASC' : 'DESC',
    };

    const [newsList, total] = await this.newsRepository.findAndCount({
      where,
      order,
      relations: { author: true, category: true },
      skip: (page - 1) * limit,
      take: limit,
    });

    const data = await Promise.all(
      newsList.map((news) => this.attachCounts(news)),
    );

    return {
      data,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<NewsArticle> {
    const news = await this.newsRepository.findOne({
      where: { id },
      relations: {
        author: true,
        category: true,
      },
    });

    if (!news) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    return news;
  }

  async findOneAndRecordRead(
    id: number,
    userId: number | undefined,
  ): Promise<NewsWithCounts> {
    const news = await this.findOne(id);

    if (news.isPremium) {
      const hasAccess =
        userId !== undefined &&
        (await this.subscriptionsService.hasActivePremiumAccess(userId));

      if (!hasAccess) {
        throw new ForbiddenException(
          'Bu haberi okumak için aktif bir premium aboneliğiniz olmalı',
        );
      }
    }

    // Misafir (giriş yapmamış) ziyaretçiler için okunma kaydı tutulmuyor —
    // UserAction bir kullanıcıya bağlı olmak zorunda.
    if (userId !== undefined) {
      await this.userActionsService.create(userId, ActionType.READ, news.id);
    }

    return this.attachCounts(news);
  }

  // Önce etiket ortaklığına göre, yeterli sonuç yoksa aynı kategorideki
  // haberlerle tamamlayarak "benzer haberler" listesi döner.
  async findRelated(id: number): Promise<NewsWithCounts[]> {
    const news = await this.findOne(id);
    const limit = 4;

    const relatedIds = await this.tagsService.findRelatedNewsIds(id);

    if (relatedIds.length < limit) {
      const sameCategoryNews = await this.newsRepository.find({
        where: { category: { id: news.category.id } },
        order: { createdAt: 'DESC' },
        take: limit * 2,
      });

      for (const candidate of sameCategoryNews) {
        if (relatedIds.length >= limit) {
          break;
        }

        if (candidate.id !== id && !relatedIds.includes(candidate.id)) {
          relatedIds.push(candidate.id);
        }
      }
    }

    if (relatedIds.length === 0) {
      return [];
    }

    const relatedNews = await this.newsRepository.find({
      where: { id: In(relatedIds.slice(0, limit)) },
      relations: { author: true, category: true },
    });

    return Promise.all(relatedNews.map((item) => this.attachCounts(item)));
  }

  async create(body: CreateNewsDto, authorId: number): Promise<NewsArticle> {
    const author = await this.userRepository.findOneBy({ id: authorId });

    if (!author) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const category = await this.categoryRepository.findOneBy({
      id: body.categoryId,
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    await this.assertTitleAvailable(body.title);

    const tags = body.tagNames
      ? await this.tagsService.findOrCreateMany(body.tagNames)
      : [];

    const news = this.newsRepository.create({
      title: body.title,
      body: body.body,
      author,
      category,
      isPremium: body.isPremium ?? false,
      tags,
    });

    const savedNews = await this.newsRepository.save(news);

    await this.userActionsService.create(
      authorId,
      ActionType.WRITE,
      savedNews.id,
    );

    return savedNews;
  }

  async update(
    id: number,
    body: UpdateNewsDto,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<NewsArticle> {
    const news = await this.findOne(id);

    this.assertCanModify(
      news,
      requestingUserId,
      requestingUserRole,
      'güncelleyemezsiniz',
    );

    const { tagNames, ...newsFields } = body;

    if (newsFields.title && newsFields.title !== news.title) {
      await this.assertTitleAvailable(newsFields.title);
    }

    this.newsRepository.merge(news, newsFields);

    if (tagNames) {
      news.tags = await this.tagsService.findOrCreateMany(tagNames);
    }

    return this.newsRepository.save(news);
  }

  async remove(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<void> {
    const news = await this.findOne(id);

    this.assertCanModify(
      news,
      requestingUserId,
      requestingUserRole,
      'silemezsiniz',
    );

    await this.newsRepository.remove(news);
  }

  // Kapak görseli yükleme de update()/remove() ile aynı sahiplik kuralına tabi.
  async setCoverImage(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
    coverImageUrl: string,
  ): Promise<NewsArticle> {
    const news = await this.findOne(id);

    this.assertCanModify(
      news,
      requestingUserId,
      requestingUserRole,
      'güncelleyemezsiniz',
    );

    await this.deleteCoverImageFile(news.coverImageUrl);
    news.coverImageUrl = coverImageUrl;

    return this.newsRepository.save(news);
  }

  async removeCoverImage(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<NewsArticle> {
    const news = await this.findOne(id);

    this.assertCanModify(
      news,
      requestingUserId,
      requestingUserRole,
      'güncelleyemezsiniz',
    );

    await this.deleteCoverImageFile(news.coverImageUrl);
    news.coverImageUrl = null;

    return this.newsRepository.save(news);
  }

  // Eski kapak görseli değiştirilirken/kaldırılırken diskteki dosyayı da
  // siler. Dosya zaten yoksa (ör. Render'ın geçici diskinde yeniden başlatma
  // sonrası) sessizce yok sayılır — bu kritik bir hata değil. coverImageUrl
  // harici bir link ise (kullanıcı Google'dan bir görsel linki yapıştırdıysa)
  // bizim diskimizde silinecek bir dosya yok, o yüzden hiç denemiyoruz.
  private async deleteCoverImageFile(
    coverImageUrl: string | null | undefined,
  ): Promise<void> {
    if (!coverImageUrl?.startsWith('/uploads/news/')) {
      return;
    }

    try {
      await unlink(join(COVER_IMAGE_UPLOAD_DIR, basename(coverImageUrl)));
    } catch {
      // dosya zaten yoksa veya silinemiyorsa akışı bozma
    }
  }

  // title kolonu unique; kontrol edilmezse çakışma PostgreSQL'de patlar ve
  // kullanıcıya anlamsız bir 500 döner. Burada 409 ile anlamlı mesaj veriyoruz.
  private async assertTitleAvailable(title: string): Promise<void> {
    const existing = await this.newsRepository.findOneBy({ title });

    if (existing) {
      throw new ConflictException('Bu başlıkla bir haber zaten var');
    }
  }

  // update()/remove()/setCoverImage() üçü de aynı "sahip veya ADMIN" kuralını
  // kullandığı için tek bir yerde tutuluyor.
  private assertCanModify(
    news: NewsArticle,
    requestingUserId: number,
    requestingUserRole: UserRole,
    action: string,
  ): void {
    const isOwner = news.author.id === requestingUserId;
    const isAdmin = requestingUserRole === UserRole.ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException(`Bu haberi ${action}`);
    }
  }

  private async attachCounts(news: NewsArticle): Promise<NewsWithCounts> {
    const likeCount = await this.likesService.countForNews(news.id);
    const commentCount = await this.commentsService.countForNews(news.id);
    const viewCount = await this.userActionsService.countReadsForNews(news.id);
    const tags = await this.tagsService.findForNews(news.id);

    return { ...news, likeCount, commentCount, viewCount, tags };
  }
}
