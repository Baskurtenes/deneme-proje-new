import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserAction } from './entities/user-action.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { CreateUserActionDto } from './dto/create-user-action.dto';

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

  // Yeni bir action kaydı oluşturur. userId, çağıran yerden (controller'da
  // @CurrentUser'dan) gelir, client'tan asla direkt alınmaz. Bu metot
  // news.service.ts tarafından, haber görüntülenince/yazılınca/
  // alkışlanınca otomatik çağrılıyor — hiçbir HTTP endpoint'i doğrudan
  // bunu çağırmıyor.
  async create(userId: number, body: CreateUserActionDto) {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    // Body'de gelen newsId, gerçekten var olan bir haber mi diye bakıyoruz.
    const news = await this.newsRepository.findOneBy({ id: body.newsId });

    if (!news) {
      throw new NotFoundException('Haber bulunamadı');
    }

    const newAction = this.userActionRepository.create({
      user: user,
      actionType: body.actionType,
      news: news,
    });

    return this.userActionRepository.save(newAction);
  }

  // Tüm action kayıtlarını getirir (Postman ile test/inceleme amaçlı).
  findAll() {
    return this.userActionRepository.find({
      relations: { user: true, news: true },
    });
  }

  // Bir kullanıcının yaptığı tüm action'ları listeler.
  // Hem kendi action'larımı (/me) hem admin'in başkasının action'larını
  // görmesi (/users/:userId/stats) için kullanılıyor.
  findActionsOfUser(userId: number) {
    return this.userActionRepository.find({
      where: { user: { id: userId } },
      relations: { news: true },
      order: { createdAt: 'DESC' },
    });
  }
}
