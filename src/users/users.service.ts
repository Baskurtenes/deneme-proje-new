import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from './entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,
  ) {}

  // Tüm kullanıcıları getirme işlemi.
  findAll() {
    return this.userRepository.find();
  }

  // İstediğimiz bir kullanıcıyı getiriyoruz.
  async findOne(id: number) {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    return user;
  }

  // Yeni bir kullanıcı yaratıyoruz. Şifre, database'e düz metin olarak
  // değil, bcrypt ile hash'lenmiş haliyle kaydediliyor.
  async create(body: CreateUserDto) {
    const hashedPassword = await bcrypt.hash(body.password, 10);

    const user = this.userRepository.create({
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);

    return {
      id: savedUser.id,
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      email: savedUser.email,
    };
  }

  // Kullanıcının bilgilerini günceller. Şifre de değiştiriliyorsa
  // tekrar bcrypt ile hash'lenir.
  async update(id: number, body: UpdateUserDto) {
    const user = await this.findOne(id);

    if (body.password) {
      body.password = await bcrypt.hash(body.password, 10);
    }

    this.userRepository.merge(user, body);

    await this.userRepository.save(user);

    return this.findOne(id);
  }

  // Kullanıcının okuduğu haberler listesine yenisini ekler.
  async addNewsToReadList(userId: number, newsId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { readNews: true },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    const news = await this.newsRepository.findOneBy({ id: newsId });

    if (!news) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    user.readNews.push(news);

    return this.userRepository.save(user);
  }

  // Kullanıcının okuduğu haberlerin listesini getirir.
  async getReadNews(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { readNews: true },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    return user.readNews;
  }
}
