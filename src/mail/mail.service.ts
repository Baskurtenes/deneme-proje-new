import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { NewsArticle } from '../news/entities/news.entity';
import { NewsStatus } from '../news/enums/news-status.enum';
import { toExcerpt } from '../news/excerpt';
import { User } from '../users/entities/users.entity';
import { SendgridEmailProvider } from './providers/sendgrid-email.provider';
import { getAppUrl } from '../common/app-url';

export interface SendNewsMailResult {
  sentCount: number;
}

@Injectable()
export class MailService {
  constructor(
    @InjectRepository(NewsArticle)
    private readonly newsRepository: Repository<NewsArticle>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly emailProvider: SendgridEmailProvider,
  ) {}

  async sendNewsToUsers(
    newsId: number,
    userIds?: number[],
  ): Promise<SendNewsMailResult> {
    const news = await this.newsRepository.findOneBy({
      id: newsId,
      status: NewsStatus.PUBLISHED,
    });

    if (!news) {
      throw new NotFoundException('Yayında böyle bir haber bulunamadı');
    }

    const users = await this.findRecipients(userIds);

    let text = news.body;

    if (news.isPremium) {
      text = toExcerpt(news.body, 300);
    }

    const newsLink = `${getAppUrl()}/haber/${news.slug}`;
    const mailBody = `${text}\n\nHaberin tamamı için: ${newsLink}`;

    let sentCount = 0;

    for (const user of users) {
      const result = await this.emailProvider.send(
        user.email,
        news.title,
        mailBody,
      );

      if (result.success) {
        sentCount += 1;
      }
    }

    return { sentCount };
  }

  private findRecipients(userIds?: number[]): Promise<User[]> {
    const hasSelectedUsers = userIds !== undefined && userIds.length > 0;

    if (hasSelectedUsers) {
      return this.userRepository.find({ where: { id: In(userIds) } });
    }

    return this.userRepository.find();
  }
}
