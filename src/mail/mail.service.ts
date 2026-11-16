import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { NewsArticle } from '../news/entities/news.entity';
import { NewsStatus } from '../news/enums/news-status.enum';
import { toExcerpt } from '../news/excerpt';
import { User } from '../users/entities/users.entity';
import { SendgridEmailProvider } from './providers/sendgrid-email.provider';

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

    private emailProvider: SendgridEmailProvider,
  ) {}

  // Admin, seçtiği bir haberi seçtiği kullanıcılara (veya userIds boşsa
  // tüm kullanıcılara) mail olarak gönderir — şifre sıfırlama mailiyle aynı
  // SendGrid hesabı/API key'i üzerinden.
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

    const users =
      userIds && userIds.length > 0
        ? await this.userRepository.find({ where: { id: In(userIds) } })
        : await this.userRepository.find();

    // Premium haberin tam metni abone olmayanlara mail ile gitmesin diye
    // premium haberlerde sadece bir önizleme gönderiliyor.
    const text = news.isPremium ? toExcerpt(news.body, 300) : news.body;
    const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
    const mailBody = `${text}\n\nHaberin tamamı için: ${appUrl}/haber/${news.slug}`;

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
}
