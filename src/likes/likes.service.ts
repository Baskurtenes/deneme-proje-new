import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Like } from './entities/like.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { NewsStatus } from '../news/enums/news-status.enum';
import { UserActionsService } from '../user-actions/user-actions.service';
import { ActionType } from '../user-actions/enums/action-type.enum';

export interface LikeResult {
  likeCount: number;
}

@Injectable()
export class LikesService {
  constructor(
    @InjectRepository(Like)
    private readonly likeRepository: Repository<Like>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(NewsArticle)
    private readonly newsRepository: Repository<NewsArticle>,
    private readonly userActionsService: UserActionsService,
  ) {}

  async like(newsId: number, userId: number): Promise<LikeResult> {
    const news = await this.newsRepository.findOneBy({
      id: newsId,
      status: NewsStatus.PUBLISHED,
    });

    if (!news) {
      throw new NotFoundException('Haber bulunamadı');
    }

    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const existingLike = await this.findLike(newsId, userId);

    if (existingLike) {
      throw new ConflictException('Bu haberi zaten beğendiniz');
    }

    const newLike = this.likeRepository.create({ user, news });
    await this.likeRepository.save(newLike);

    await this.userActionsService.create(userId, ActionType.LIKE, newsId);

    return { likeCount: await this.countForNews(newsId) };
  }

  async unlike(newsId: number, userId: number): Promise<void> {
    const existingLike = await this.findLike(newsId, userId);

    if (!existingLike) {
      throw new NotFoundException('Bu haberi beğenmemişsiniz');
    }

    await this.likeRepository.remove(existingLike);
  }

  countForNews(newsId: number): Promise<number> {
    return this.likeRepository.count({ where: { news: { id: newsId } } });
  }

  private findLike(newsId: number, userId: number): Promise<Like | null> {
    return this.likeRepository.findOne({
      where: { user: { id: userId }, news: { id: newsId } },
    });
  }
}
