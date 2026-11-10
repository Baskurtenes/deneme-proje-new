import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { NewsArticle } from '../news/entities/news.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  findAll(): Promise<Category[]> {
    return this.categoryRepository.find();
  }

  create(body: CreateCategoryDto): Promise<Category> {
    const category = this.categoryRepository.create(body);

    return this.categoryRepository.save(category);
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOneBy({ id });

    if (!category) {
      throw new NotFoundException('Kategori bulunamadı');
    }

    return category;
  }

  async update(id: number, body: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);

    this.categoryRepository.merge(category, body);

    return this.categoryRepository.save(category);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);

    await this.categoryRepository.remove(category);
  }

  async findNewsByCategory(name: string): Promise<NewsArticle[]> {
    const category = await this.categoryRepository.findOne({
      where: { name },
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
