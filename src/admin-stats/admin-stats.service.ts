import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { NewsStatus } from '../news/enums/news-status.enum';
import { Comment } from '../comments/entities/comment.entity';
import { Like } from '../likes/entities/like.entity';

export interface TopLikedNews {
  newsId: number;
  title: string;
  likeCount: number;
}

export interface AdminStats {
  totalUsers: number;
  totalNews: number;
  pendingNews: number;
  totalComments: number;
  totalLikes: number;
  topLikedNews: TopLikedNews[];
}

@Injectable()
export class AdminStatsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(NewsArticle)
    private readonly newsRepository: Repository<NewsArticle>,
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    @InjectRepository(Like)
    private readonly likeRepository: Repository<Like>,
  ) {}

  async getStats(): Promise<AdminStats> {
    const totalUsers = await this.userRepository.count();
    const totalNews = await this.newsRepository.count();
    const pendingNews = await this.newsRepository.count({
      where: { status: NewsStatus.PENDING },
    });
    const totalComments = await this.commentRepository.count();
    const totalLikes = await this.likeRepository.count();
    const topLikedNews = await this.getTopLikedNews();

    return {
      totalUsers,
      totalNews,
      pendingNews,
      totalComments,
      totalLikes,
      topLikedNews,
    };
  }

  private async getTopLikedNews(): Promise<TopLikedNews[]> {
    const rows: { newsId: string; title: string; likeCount: string }[] =
      await this.likeRepository
        .createQueryBuilder('like')
        .leftJoin('like.news', 'news')
        .select('news.id', 'newsId')
        .addSelect('news.title', 'title')
        .addSelect('COUNT(like.id)', 'likeCount')
        .groupBy('news.id')
        .addGroupBy('news.title')
        .orderBy('"likeCount"', 'DESC')
        .limit(5)
        .getRawMany();

    return rows.map((row) => ({
      newsId: Number(row.newsId),
      title: row.title,
      likeCount: Number(row.likeCount),
    }));
  }
}
