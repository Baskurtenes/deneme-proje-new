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
    private userActionRepository: Repository<UserAction>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,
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

  // Haberin sadece kimliği ve başlığı seçiliyor: kullanıcı abone değilken
  // beğendiği bir premium haberin metni bu liste üzerinden sızmasın.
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

  // "En çok okunanlar" için: `since` tarihinden bu yana yayındaki her haberin
  // kaç kez okunduğunu sayar, en çok okunandan başlayarak `limit` kadar döner.
  // SQL karşılığı kabaca:
  //   SELECT news.id, COUNT(action.id) FROM user_actions action
  //   JOIN news ON ... WHERE actionType = 'read' AND createdAt >= :since
  //   GROUP BY news.id ORDER BY COUNT DESC LIMIT :limit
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

    // PostgreSQL COUNT sonucunu metin olarak döndürdüğü için sayıya çeviriyoruz.
    return rows.map((row) => ({
      newsId: Number(row.newsId),
      readCount: Number(row.readCount),
    }));
  }

  // Kullanıcının okuma geçmişi için: en yeni okunan en üstte olacak şekilde
  // tüm READ kayıtlarını döner. Aynı haberi birden fazla kez okumuş olabilir
  // (her GET /news/:id bir READ kaydı yaratır) — tekilleştirme UsersService
  // tarafında yapılıyor.
  findReadHistoryForUser(userId: number): Promise<UserAction[]> {
    return this.userActionRepository.find({
      where: { user: { id: userId }, actionType: ActionType.READ },
      relations: { news: { category: true, author: true } },
      order: { createdAt: 'DESC' },
    });
  }
}
