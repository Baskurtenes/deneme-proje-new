import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { NewsArticle } from '../news/entities/news.entity';
import { User } from '../users/entities/users.entity';
import { MockEmailProvider } from './providers/mock-email.provider';

export interface SendNewsMailResult {
  sentCount: number;
}

@Injectable()
export class MailService {
  constructor(
    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    private emailProvider: MockEmailProvider,
  ) {}

  // Admin, seçtiği bir haberi seçtiği kullanıcılara (veya userIds boşsa
  // tüm kullanıcılara) mail olarak gönderir. Gerçek bir SMTP servisi yok —
  // MockEmailProvider gönderimi loglar, projenin ödeme akışındaki
  // MockPaymentProvider ile aynı mantık.
  async sendNewsToUsers(
    newsId: number,
    userIds?: number[],
  ): Promise<SendNewsMailResult> {
    const news = await this.newsRepository.findOneBy({ id: newsId });

    if (!news) {
      throw new NotFoundException('Haber bulunamadı');
    }

    const users =
      userIds && userIds.length > 0
        ? await this.userRepository.find({ where: { id: In(userIds) } })
        : await this.userRepository.find();

    let sentCount = 0;

    for (const user of users) {
      const result = await this.emailProvider.send(
        user.email,
        news.title,
        `${news.body}\n\nHaberin tamamı için: /news-detail.html?id=${news.id}`,
      );

      if (result.success) {
        sentCount += 1;
      }
    }

    return { sentCount };
  }
}
