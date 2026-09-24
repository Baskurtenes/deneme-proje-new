import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { NewsArticle } from './entities/news.entity';
import { User } from '../users/entities/users.entity';
import { Category } from '../categories/entities/category.entity';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { UserActionsService } from '../user-actions/user-actions.service';
import { ActionType } from '../user-actions/enums/action-type.enum';

@Injectable()
export class NewsService {
  constructor(
    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

    // Haber görüntüleme/yazma/alkışlama olaylarını loglamak için.
    private userActionsService: UserActionsService,
  ) {}

  // Tüm haberleri getirme metodu.
  findAll() {
    return this.newsRepository.find({
      relations: {
        author: true,
        category: true,
      },
    });
  }

  // Belirli bir haberi getirme metodu. Sadece lookup yapar, hiçbir action
  // kaydı OLUŞTURMAZ — çünkü update() ve applause() gibi başka metotlar da
  // bunu içeriden kullanıyor, her çağrıldığında READ kaydı atılması yanlış olur.
  async findOne(id: number) {
    const news = await this.newsRepository.findOne({
      where: { id },
      relations: {
        author: true,
        category: true,
      },
    });

    if (!news) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    return news;
  }

  // Controller'ın GET /news/:id için çağırdığı metot. Haberi getirir VE
  // otomatik bir READ action kaydı oluşturur — loglama mantığı burada,
  // controller sadece bu metodu çağırır.
  async findOneAndRecordRead(id: number, userId: number) {
    const news = await this.findOne(id);

    await this.userActionsService.create(userId, {
      actionType: ActionType.READ,
      newsId: news.id,
    });

    return news;
  }

  // Haber yaratma metodu. authorId, JWT'den gelen giriş yapmış kullanıcıdır.
  // Haber kaydedildikten sonra otomatik bir WRITE action kaydı da oluşturur.
  async create(body: CreateNewsDto, authorId: number) {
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

    const news = this.newsRepository.create({
      title: body.title,
      body: body.body,
      author,
      category,
    });

    const savedNews = await this.newsRepository.save(news);

    await this.userActionsService.create(authorId, {
      actionType: ActionType.WRITE,
      newsId: savedNews.id,
    });

    return savedNews;
  }

  // Bir haberi alkışlar. Haberin var olduğunu kontrol eder (yoksa
  // NotFoundException fırlar), sonra bir APPLAUSE action kaydı oluşturur.
  async applause(id: number, userId: number) {
    const news = await this.findOne(id);

    return this.userActionsService.create(userId, {
      actionType: ActionType.APPLAUSE,
      newsId: news.id,
    });
  }

  // Haberde değişiklik yapmak istersek kullanacağımız metot.
  async update(id: number, body: UpdateNewsDto) {
    const news = await this.findOne(id);
    this.newsRepository.merge(news, body);
    return this.newsRepository.save(news);
  }
}
