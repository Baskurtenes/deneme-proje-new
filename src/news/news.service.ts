import { Injectable, NotFoundException } from '@nestjs/common';
import { New } from './entities/news.entity';
import { User } from '../users/entities/users.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UpdateNewDto } from './dto/update-news.dto';
import { CreateNewDto } from './dto/create-news.dto';
import { Category } from '../categories/entities/category.entity';

@Injectable()
export class NewsService {
  constructor(
    @InjectRepository(New)
    private newRepository: Repository<New>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  // Tüm haberleri getirme metodu.
  findAll() {
    return this.newRepository.find({
      relations: {
        author: true,
        category: true,
      },
    });
  }

  // Belirli bir haberi getirme metodu.
  async findOne(id: number) {
    const foundNew = await this.newRepository.findOne({
      where: {
        id: id,
      },
      relations: {
        author: true,
        category: true,
      },
    });

    if (!foundNew) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    return foundNew;
  }

  // Haber yaratma metodu. authorId, JWT'den gelen giriş yapmış kullanıcıdır.
  async create(body: CreateNewDto, authorId: number) {
    const authorUser = await this.userRepository.findOneBy({
      id: authorId,
    });

    if (!authorUser) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const category = await this.categoryRepository.findOneBy({
      id: body.categoryId,
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    const newNew = this.newRepository.create({
      title: body.title,
      body: body.body,
      author: authorUser,
      category: category,
    });

    return this.newRepository.save(newNew);
  }

  // Haberde değişiklik yapmak istersek kullanacağımız metot.
  async update(id: number, body: UpdateNewDto) {
    const updateNew = await this.findOne(id);
    this.newRepository.merge(updateNew, body);
    return this.newRepository.save(updateNew);
  }
}
