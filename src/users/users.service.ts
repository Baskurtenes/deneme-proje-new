import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/users.entity';
import { New } from '../news/entities/news.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(New)
    private newsRepository: Repository<New>,
  ) {}

  // Tüm kullanıcıları getirme işlemi.
  findAll() {
    return this.userRepository.find();
  }
  // İstediğimiz bir kullanıcıyı getiriyoruz.
  async findOne(id: number) {
    const user = await this.userRepository.findOneBy({ id: id });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }
    return user;
  }

  // Burada yeni bir kullanıcı yaratıyoruz.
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

  // Burada kullanıcının değiştirmek istediği bilgileri değiştiriyoruz.
  async update(id: number, body: UpdateUserDto) {
    const user = await this.findOne(id);

    if (body.password) {
      body.password = await bcrypt.hash(body.password, 10);
    }

    this.userRepository.merge(user, body);

    await this.userRepository.save(user);

    return this.findOne(id);
  }

  // Burada kullanıcının okuduğu haberler listesine yenisini ekliyoruz.
  async addNewsToReadList(userId: number, newsId: number) {
    const user = await this.userRepository.findOne({
      where: {
        id: userId,
      },
      relations: {
        readNews: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    const news = await this.newsRepository.findOneBy({
      id: newsId,
    });

    if (!news) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    user.readNews.push(news);

    return this.userRepository.save(user);
  }

  // Kullanıcının okuduğu haberlerin listesini getiriyoruz.
  async getReadNews(userId: number) {
    const user = await this.userRepository.findOne({
      where: {
        id: userId,
      },
      relations: {
        readNews: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    return user.readNews;
  }
}
