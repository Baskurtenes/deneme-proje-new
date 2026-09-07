import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  // Tüm kategorileri getiren metot.
  findAll() {
    return this.categoryRepository.find();
  }

  // Yeni bir kategori yaratmak için kullanılan metot.
  create(body: CreateCategoryDto) {
    const category = this.categoryRepository.create(body);

    return this.categoryRepository.save(category);
  }

  // Kategori ismi ile içindeki haberleri bulan metot.
  async findNewsByCategory(name: string) {
    const category = await this.categoryRepository.findOne({
      where: { name: name },
      relations: {
        news: true,
      },
    });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    return category.news;
  }
}
