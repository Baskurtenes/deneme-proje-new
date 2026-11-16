import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FindOptionsOrder,
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  Repository,
} from 'typeorm';

import { NewsArticle } from './entities/news.entity';
import { NewsStatus } from './enums/news-status.enum';
import { slugify } from './slugify';
import { toExcerpt } from './excerpt';
import { User } from '../users/entities/users.entity';
import { PublicAuthor, toPublicAuthor } from '../users/public-author';
import { Category } from '../categories/entities/category.entity';
import { Tag } from '../tags/entities/tag.entity';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { UserActionsService } from '../user-actions/user-actions.service';
import { ActionType } from '../user-actions/enums/action-type.enum';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { LikesService } from '../likes/likes.service';
import { CommentsService } from '../comments/comments.service';
import { TagsService } from '../tags/tags.service';
import { ImagesService } from '../images/images.service';
import { UserRole } from '../users/enums/user-role.enum';
import { JwtPayload } from '../authentication/interfaces/jwt-payload.interface';

// Listelerde premium haberin metni yerine gösterilen önizlemenin uzunluğu.
const PREMIUM_PREVIEW_LENGTH = 200;

export interface FindAllNewsOptions {
  page?: number;
  limit?: number;
  sort?: 'newest' | 'oldest';
  categoryId?: number;
  authorId?: number;
  search?: string;
}

// API'nin döndüğü haber şekli. Entity'yi olduğu gibi dönmek yerine bu şekle
// çeviriyoruz ki yazarın e-postası gibi alanlar dışarı sızmasın.
export interface NewsResponse {
  id: number;
  title: string;
  slug: string | null;
  body: string;
  isPremium: boolean;
  status: NewsStatus;
  coverImageUrl: string | null;
  createdAt: Date;
  author: PublicAuthor;
  category: Category;
  tags: Tag[];
  likeCount: number;
  commentCount: number;
  viewCount: number;
}

export interface PaginatedNews {
  data: NewsResponse[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface MostReadNews {
  id: number;
  title: string;
  slug: string | null;
  isPremium: boolean;
  category: Category;
  readCount: number;
}

@Injectable()
export class NewsService implements OnModuleInit {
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

    private imagesService: ImagesService,
  ) {}

  // slug kolonu sonradan eklendi; uygulama açılırken slug'ı olmayan eski
  // haberlere bir kerelik slug üretiyoruz.
  async onModuleInit(): Promise<void> {
    const newsWithoutSlug = await this.newsRepository.find({
      where: { slug: IsNull() },
    });

    for (const news of newsWithoutSlug) {
      await this.newsRepository.update(news.id, { slug: buildSlug(news) });
    }
  }

  // Herkese açık liste: sadece yayındaki haberler.
  async findAll(options: FindAllNewsOptions): Promise<PaginatedNews> {
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 10;

    const baseWhere: FindOptionsWhere<NewsArticle> = {
      status: NewsStatus.PUBLISHED,
    };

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

      // where bir dizi olunca TypeORM bunları OR ile birleştirir.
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
      newsList.map((news) => this.toResponse(news, { previewOnly: true })),
    );

    return {
      data,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Yazarın kendi haberleri — onay bekleyen ve reddedilenler dahil.
  async findMine(authorId: number): Promise<NewsResponse[]> {
    const newsList = await this.newsRepository.find({
      where: { author: { id: authorId } },
      relations: { author: true, category: true },
      order: { createdAt: 'DESC' },
    });

    return Promise.all(newsList.map((news) => this.toResponse(news)));
  }

  // Editör (admin) paneli için: onay bekleyen haberler, en eskisi önce.
  async findPending(): Promise<NewsResponse[]> {
    const newsList = await this.newsRepository.find({
      where: { status: NewsStatus.PENDING },
      relations: { author: true, category: true },
      order: { createdAt: 'ASC' },
    });

    return Promise.all(newsList.map((news) => this.toResponse(news)));
  }

  // Son `days` gün içinde en çok okunan yayındaki haberler.
  async findMostRead(limit: number, days: number): Promise<MostReadNews[]> {
    const since = new Date();
    since.setDate(since.getDate() - Math.min(days, 30));

    const counts = await this.userActionsService.countReadsSince(
      since,
      Math.min(limit, 20),
    );

    if (counts.length === 0) {
      return [];
    }

    const newsList = await this.newsRepository.find({
      where: { id: In(counts.map((row) => row.newsId)) },
      relations: { category: true },
    });

    // find() sırayı korumaz; okunma sayısına göre sıralı listeyi koruyoruz.
    return counts
      .map((row) => {
        const news = newsList.find((item) => item.id === row.newsId);

        if (!news) {
          return null;
        }

        return {
          id: news.id,
          title: news.title,
          slug: news.slug,
          isPremium: news.isPremium,
          category: news.category,
          readCount: row.readCount,
        };
      })
      .filter((item): item is MostReadNews => item !== null);
  }

  // Servis içi kullanım: haberi yazar ve kategorisiyle birlikte getirir.
  async findOne(id: number): Promise<NewsArticle> {
    const news = await this.newsRepository.findOne({
      where: { id },
      relations: {
        author: true,
        category: true,
      },
    });

    if (!news) {
      throw new NotFoundException('Haber bulunamadı');
    }

    return news;
  }

  // GET /news/:id — bir okuyucunun (misafir veya giriş yapmış) haberi açması.
  async findOneForReader(
    id: number,
    viewer: JwtPayload | undefined,
  ): Promise<NewsResponse> {
    const news = await this.findOne(id);

    const isOwner = viewer?.userId === news.author.id;
    const isAdmin = viewer?.role === UserRole.ADMIN;

    // Yayında olmayan haber, yazarı ve admin dışında "yok" sayılır.
    if (news.status !== NewsStatus.PUBLISHED && !isOwner && !isAdmin) {
      throw new NotFoundException('Haber bulunamadı');
    }

    if (news.isPremium && !isOwner && !isAdmin) {
      const hasAccess =
        viewer !== undefined &&
        (await this.subscriptionsService.hasActivePremiumAccess(viewer.userId));

      if (!hasAccess) {
        throw new ForbiddenException(
          'Bu haberi okumak için aktif bir premium aboneliğiniz olmalı',
        );
      }
    }

    // Okunma kaydı sadece giriş yapmış kullanıcılar ve yayındaki haberler
    // için tutulur (UserAction bir kullanıcıya bağlı olmak zorunda).
    if (viewer && news.status === NewsStatus.PUBLISHED) {
      await this.userActionsService.create(
        viewer.userId,
        ActionType.READ,
        news.id,
      );
    }

    return this.toResponse(news);
  }

  // /haber/:slug sayfasının paylaşım önizlemesi için.
  findPublishedBySlug(slug: string): Promise<NewsArticle | null> {
    return this.newsRepository.findOneBy({
      slug,
      status: NewsStatus.PUBLISHED,
    });
  }

  // Önce etiket ortaklığına göre, yeterli sonuç yoksa aynı kategorideki
  // haberlerle tamamlayarak "benzer haberler" listesi döner.
  async findRelated(id: number): Promise<NewsResponse[]> {
    const news = await this.findOne(id);
    const limit = 4;

    const relatedIds = await this.tagsService.findRelatedNewsIds(id);

    if (relatedIds.length < limit) {
      const sameCategoryNews = await this.newsRepository.find({
        where: {
          category: { id: news.category.id },
          status: NewsStatus.PUBLISHED,
        },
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
      where: {
        id: In(relatedIds.slice(0, limit)),
        status: NewsStatus.PUBLISHED,
      },
      relations: { author: true, category: true },
    });

    return Promise.all(
      relatedNews.map((item) => this.toResponse(item, { previewOnly: true })),
    );
  }

  async create(
    body: CreateNewsDto,
    authorId: number,
    authorRole: UserRole,
  ): Promise<NewsResponse> {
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
      // Editör (admin) kendi haberini direkt yayınlar; diğer yazarların
      // haberi editör onayına düşer.
      status:
        authorRole === UserRole.ADMIN
          ? NewsStatus.PUBLISHED
          : NewsStatus.PENDING,
    });

    const savedNews = await this.newsRepository.save(news);

    // Slug, benzersiz olsun diye id'yi içeriyor; id ise ancak kayıttan sonra
    // belli olduğu için slug ikinci adımda yazılıyor.
    savedNews.slug = buildSlug(savedNews);
    await this.newsRepository.update(savedNews.id, { slug: savedNews.slug });

    await this.userActionsService.create(
      authorId,
      ActionType.WRITE,
      savedNews.id,
    );

    return this.toResponse(savedNews);
  }

  async update(
    id: number,
    body: UpdateNewsDto,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<NewsResponse> {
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

    this.sendBackToReview(news, requestingUserRole);

    return this.toResponse(await this.newsRepository.save(news));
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

    await this.imagesService.removeByUrl(news.coverImageUrl);
    await this.newsRepository.remove(news);
  }

  async uploadCoverImage(
    id: number,
    file: Express.Multer.File,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<NewsResponse> {
    const news = await this.findOne(id);

    // Yetki kontrolü dosya kaydedilmeden ÖNCE: yetkisiz bir istek
    // veritabanına boşuna görsel yazmasın.
    this.assertCanModify(
      news,
      requestingUserId,
      requestingUserRole,
      'güncelleyemezsiniz',
    );

    const imageUrl = await this.imagesService.save(file);

    return this.replaceCoverImage(news, imageUrl, requestingUserRole);
  }

  async setCoverImageUrl(
    id: number,
    imageUrl: string,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<NewsResponse> {
    const news = await this.findOne(id);

    this.assertCanModify(
      news,
      requestingUserId,
      requestingUserRole,
      'güncelleyemezsiniz',
    );

    return this.replaceCoverImage(news, imageUrl, requestingUserRole);
  }

  async removeCoverImage(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<NewsResponse> {
    const news = await this.findOne(id);

    this.assertCanModify(
      news,
      requestingUserId,
      requestingUserRole,
      'güncelleyemezsiniz',
    );

    await this.imagesService.removeByUrl(news.coverImageUrl);
    news.coverImageUrl = null;

    return this.toResponse(await this.newsRepository.save(news));
  }

  // Editör (admin) kararları.
  async publish(id: number): Promise<NewsResponse> {
    return this.changeStatus(id, NewsStatus.PUBLISHED);
  }

  async reject(id: number): Promise<NewsResponse> {
    return this.changeStatus(id, NewsStatus.REJECTED);
  }

  private async changeStatus(
    id: number,
    status: NewsStatus,
  ): Promise<NewsResponse> {
    const news = await this.findOne(id);
    news.status = status;

    return this.toResponse(await this.newsRepository.save(news));
  }

  private async replaceCoverImage(
    news: NewsArticle,
    imageUrl: string,
    requestingUserRole: UserRole,
  ): Promise<NewsResponse> {
    await this.imagesService.removeByUrl(news.coverImageUrl);
    news.coverImageUrl = imageUrl;

    this.sendBackToReview(news, requestingUserRole);

    return this.toResponse(await this.newsRepository.save(news));
  }

  // Admin olmayan bir yazar haberinde değişiklik yaparsa haber tekrar editör
  // onayına düşer; yoksa onaylanan bir haber sonradan herhangi bir içerikle
  // değiştirilebilirdi.
  private sendBackToReview(news: NewsArticle, role: UserRole): void {
    if (role !== UserRole.ADMIN) {
      news.status = NewsStatus.PENDING;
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

  // update/remove/kapak görseli işlemleri aynı "sahip veya ADMIN" kuralını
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

  // Entity'yi API cevabına çevirir: sayaçları ve etiketleri ekler, yazarı
  // herkese açık alanlarına indirger. previewOnly: listelerde premium haberin
  // tam metni yerine sadece bir önizleme gönderilir.
  private async toResponse(
    news: NewsArticle,
    { previewOnly = false } = {},
  ): Promise<NewsResponse> {
    const likeCount = await this.likesService.countForNews(news.id);
    const commentCount = await this.commentsService.countForNews(news.id);
    const viewCount = await this.userActionsService.countReadsForNews(news.id);
    const tags = await this.tagsService.findForNews(news.id);

    const hideBody = previewOnly && news.isPremium;

    return {
      id: news.id,
      title: news.title,
      slug: news.slug,
      body: hideBody ? toExcerpt(news.body, PREMIUM_PREVIEW_LENGTH) : news.body,
      isPremium: news.isPremium,
      status: news.status,
      coverImageUrl: news.coverImageUrl ?? null,
      createdAt: news.createdAt,
      author: toPublicAuthor(news.author),
      category: news.category,
      tags,
      likeCount,
      commentCount,
      viewCount,
    };
  }
}

function buildSlug(news: NewsArticle): string {
  return `${slugify(news.title)}-${news.id}`;
}
