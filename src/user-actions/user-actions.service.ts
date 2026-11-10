import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserAction } from './entities/user-action.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { ActionType } from './enums/action-type.enum';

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

  findActionsOfUser(userId: number): Promise<UserAction[]> {
    return this.userActionRepository.find({
      where: { user: { id: userId } },
      relations: { news: true },
      order: { createdAt: 'DESC' },
    });
  }

  countReadsForNews(newsId: number): Promise<number> {
    return this.userActionRepository.count({
      where: { news: { id: newsId }, actionType: ActionType.READ },
    });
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
