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

const PREMIUM_PREVIEW_LENGTH = 200;
const RELATED_NEWS_LIMIT = 4;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

export interface FindAllNewsOptions {
  page?: number;
  limit?: number;
  sort?: 'newest' | 'oldest';
  categoryId?: number;
  authorId?: number;
  search?: string;
}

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
    private readonly newsRepository: Repository<NewsArticle>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly userActionsService: UserActionsService,
    private readonly subscriptionsService: SubscriptionsService,
    private readonly likesService: LikesService,
    private readonly commentsService: CommentsService,
    private readonly tagsService: TagsService,
    private readonly imagesService: ImagesService,
  ) {}

  async onModuleInit(): Promise<void> {
    const newsWithoutSlug = await this.newsRepository.find({
      where: { slug: IsNull() },
    });

    for (const news of newsWithoutSlug) {
      await this.newsRepository.update(news.id, { slug: buildSlug(news) });
    }
  }

  async findAll(options: FindAllNewsOptions): Promise<PaginatedNews> {
    const page = positiveOrDefault(options.page, 1);
    const requestedLimit = positiveOrDefault(options.limit, DEFAULT_PAGE_SIZE);
    const limit = Math.min(requestedLimit, MAX_PAGE_SIZE);

    const filters = this.buildListFilters(options);

    let where: FindOptionsWhere<NewsArticle> | FindOptionsWhere<NewsArticle>[] =
      filters;

    if (options.search) {
      where = await this.buildSearchConditions(filters, options.search);
    }

    const order = this.buildListOrder(options.sort);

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

  private buildListFilters(
    options: FindAllNewsOptions,
  ): FindOptionsWhere<NewsArticle> {
    const filters: FindOptionsWhere<NewsArticle> = {
      status: NewsStatus.PUBLISHED,
    };

    if (options.categoryId) {
      filters.category = { id: options.categoryId };
    }

    if (options.authorId) {
      filters.author = { id: options.authorId };
    }

    return filters;
  }

  private async buildSearchConditions(
    filters: FindOptionsWhere<NewsArticle>,
    search: string,
  ): Promise<FindOptionsWhere<NewsArticle>[]> {
    const newsIdsWithMatchingTag =
      await this.tagsService.findNewsIdsMatching(search);

    const conditions: FindOptionsWhere<NewsArticle>[] = [
      { ...filters, title: ILike(`%${search}%`) },
      { ...filters, body: ILike(`%${search}%`) },
    ];

    if (newsIdsWithMatchingTag.length > 0) {
      conditions.push({ ...filters, id: In(newsIdsWithMatchingTag) });
    }

    return conditions;
  }

  private buildListOrder(
    sort: FindAllNewsOptions['sort'],
  ): FindOptionsOrder<NewsArticle> {
    if (sort === 'oldest') {
      return { createdAt: 'ASC' };
    }

    return { createdAt: 'DESC' };
  }

  async findMine(authorId: number): Promise<NewsResponse[]> {
    const newsList = await this.newsRepository.find({
      where: { author: { id: authorId } },
      relations: { author: true, category: true },
      order: { createdAt: 'DESC' },
    });

    return Promise.all(newsList.map((news) => this.toResponse(news)));
  }

  async findPending(): Promise<NewsResponse[]> {
    const newsList = await this.newsRepository.find({
      where: { status: NewsStatus.PENDING },
      relations: { author: true, category: true },
      order: { createdAt: 'ASC' },
    });

    return Promise.all(newsList.map((news) => this.toResponse(news)));
  }

  async findMostRead(limit: number, days: number): Promise<MostReadNews[]> {
    const periodInDays = Math.min(days, 30);
    const maxResults = Math.min(limit, 20);

    const since = new Date();
    since.setDate(since.getDate() - periodInDays);

    const readCounts = await this.userActionsService.countReadsSince(
      since,
      maxResults,
    );

    if (readCounts.length === 0) {
      return [];
    }

    const newsIds = readCounts.map((readCount) => readCount.newsId);

    const newsList = await this.newsRepository.find({
      where: { id: In(newsIds) },
      relations: { category: true },
    });

    const mostReadNews: MostReadNews[] = [];

    for (const readCount of readCounts) {
      const news = newsList.find((item) => item.id === readCount.newsId);

      if (!news) {
        continue;
      }

      mostReadNews.push({
        id: news.id,
        title: news.title,
        slug: news.slug,
        isPremium: news.isPremium,
        category: news.category,
        readCount: readCount.readCount,
      });
    }

    return mostReadNews;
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
      throw new NotFoundException('Haber bulunamadı');
    }

    return news;
  }

  async findOneForReader(
    id: number,
    viewer: JwtPayload | undefined,
  ): Promise<NewsResponse> {
    const news = await this.findOne(id);

    const isOwner = viewer?.userId === news.author.id;
    const isAdmin = viewer?.role === UserRole.ADMIN;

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

    if (viewer && news.status === NewsStatus.PUBLISHED) {
      await this.userActionsService.create(
        viewer.userId,
        ActionType.READ,
        news.id,
      );
    }

    return this.toResponse(news);
  }

  findPublishedBySlug(slug: string): Promise<NewsArticle | null> {
    return this.newsRepository.findOneBy({
      slug,
      status: NewsStatus.PUBLISHED,
    });
  }

  async findRelated(id: number): Promise<NewsResponse[]> {
    const news = await this.findOne(id);

    if (news.status !== NewsStatus.PUBLISHED) {
      throw new NotFoundException('Haber bulunamadı');
    }

    const relatedIds = await this.tagsService.findRelatedNewsIds(id);

    if (relatedIds.length < RELATED_NEWS_LIMIT) {
      await this.addSameCategoryNewsIds(news, relatedIds, RELATED_NEWS_LIMIT);
    }

    if (relatedIds.length === 0) {
      return [];
    }

    const relatedNews = await this.newsRepository.find({
      where: {
        id: In(relatedIds.slice(0, RELATED_NEWS_LIMIT)),
        status: NewsStatus.PUBLISHED,
      },
      relations: { author: true, category: true },
    });

    return Promise.all(
      relatedNews.map((item) => this.toResponse(item, { previewOnly: true })),
    );
  }

  private async addSameCategoryNewsIds(
    news: NewsArticle,
    relatedIds: number[],
    limit: number,
  ): Promise<void> {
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

      const isSameNews = candidate.id === news.id;
      const isAlreadyAdded = relatedIds.includes(candidate.id);

      if (!isSameNews && !isAlreadyAdded) {
        relatedIds.push(candidate.id);
      }
    }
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
      status:
        authorRole === UserRole.ADMIN
          ? NewsStatus.PUBLISHED
          : NewsStatus.PENDING,
    });

    const savedNews = await this.newsRepository.save(news);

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
    const news = await this.findOneToModify(
      id,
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
    const news = await this.findOneToModify(
      id,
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
    const news = await this.findOneToModify(
      id,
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
    const news = await this.findOneToModify(
      id,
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
    const news = await this.findOneToModify(
      id,
      requestingUserId,
      requestingUserRole,
      'güncelleyemezsiniz',
    );

    await this.imagesService.removeByUrl(news.coverImageUrl);
    news.coverImageUrl = null;

    return this.toResponse(await this.newsRepository.save(news));
  }

  publish(id: number): Promise<NewsResponse> {
    return this.changeStatus(id, NewsStatus.PUBLISHED);
  }

  reject(id: number): Promise<NewsResponse> {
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

  private sendBackToReview(news: NewsArticle, role: UserRole): void {
    if (role !== UserRole.ADMIN) {
      news.status = NewsStatus.PENDING;
    }
  }

  private async assertTitleAvailable(title: string): Promise<void> {
    const existing = await this.newsRepository.findOneBy({ title });

    if (existing) {
      throw new ConflictException('Bu başlıkla bir haber zaten var');
    }
  }

  private async findOneToModify(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
    action: string,
  ): Promise<NewsArticle> {
    const news = await this.findOne(id);

    const isOwner = news.author.id === requestingUserId;
    const isAdmin = requestingUserRole === UserRole.ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException(`Bu haberi ${action}`);
    }

    return news;
  }

  private async toResponse(
    news: NewsArticle,
    options: { previewOnly?: boolean } = {},
  ): Promise<NewsResponse> {
    const previewOnly = options.previewOnly ?? false;
    const likeCount = await this.likesService.countForNews(news.id);
    const commentCount = await this.commentsService.countForNews(news.id);
    const viewCount = await this.userActionsService.countReadsForNews(news.id);
    const tags = await this.tagsService.findForNews(news.id);

    const shouldHideBody = previewOnly && news.isPremium;

    let body = news.body;

    if (shouldHideBody) {
      body = toExcerpt(news.body, PREMIUM_PREVIEW_LENGTH);
    }

    return {
      id: news.id,
      title: news.title,
      slug: news.slug,
      body,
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

function positiveOrDefault(
  value: number | undefined,
  defaultValue: number,
): number {
  if (value && value > 0) {
    return value;
  }

  return defaultValue;
}
