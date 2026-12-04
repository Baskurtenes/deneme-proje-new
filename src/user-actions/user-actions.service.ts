import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserAction } from './entities/user-action.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { NewsStatus } from '../news/enums/news-status.enum';
import { ActionType } from './enums/action-type.enum';

export interface NewsReadCount {
  newsId: number;
  readCount: number;
}

@Injectable()
export class UserActionsService {
  constructor(
    @InjectRepository(UserAction)
    private readonly userActionRepository: Repository<UserAction>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(NewsArticle)
    private readonly newsRepository: Repository<NewsArticle>,
  ) {}

  async create(
    userId: number,
    actionType: ActionType,
    newsId: number,
  ): Promise<UserAction> {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const news = await this.newsRepository.findOneBy({ id: newsId });

    if (!news) {
      throw new NotFoundException('Haber bulunamadı');
    }

    const newAction = this.userActionRepository.create({
      user,
      actionType,
      news,
    });

    return this.userActionRepository.save(newAction);
  }

  findAll(): Promise<UserAction[]> {
    return this.userActionRepository.find({
      relations: { user: true, news: true },
    });
  }

  findActionsOfUser(userId: number): Promise<UserAction[]> {
    return this.userActionRepository.find({
      where: { user: { id: userId } },
      relations: { news: true },
      select: {
        id: true,
        actionType: true,
        createdAt: true,
        news: { id: true, title: true, slug: true },
      },
      order: { createdAt: 'DESC' },
    });
  }

  countReadsForNews(newsId: number): Promise<number> {
    return this.userActionRepository.count({
      where: { news: { id: newsId }, actionType: ActionType.READ },
    });
  }

  async countReadsSince(since: Date, limit: number): Promise<NewsReadCount[]> {
    const rows = await this.userActionRepository
      .createQueryBuilder('action')
      .innerJoin('action.news', 'news')
      .select('news.id', 'newsId')
      .addSelect('COUNT(action.id)', 'readCount')
      .where('action.actionType = :actionType', { actionType: ActionType.READ })
      .andWhere('action.createdAt >= :since', { since })
      .andWhere('news.status = :status', { status: NewsStatus.PUBLISHED })
      .groupBy('news.id')
      .orderBy('"readCount"', 'DESC')
      .limit(limit)
      .getRawMany<{ newsId: number; readCount: string }>();

    return rows.map((row) => ({
      newsId: Number(row.newsId),
      readCount: Number(row.readCount),
    }));
  }

  findReadHistoryForUser(userId: number): Promise<UserAction[]> {
    return this.userActionRepository.find({
      where: { user: { id: userId }, actionType: ActionType.READ },
      relations: { news: { category: true, author: true } },
      order: { createdAt: 'DESC' },
    });
  }
}
