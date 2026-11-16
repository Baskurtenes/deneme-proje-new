import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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

    @InjectRepository(NewsArticle)
    private readonly newsRepository: Repository<NewsArticle>,
  ) {}

  findAll(): Promise<Category[]> {
    return this.categoryRepository.find({ order: { id: 'ASC' } });
  }

  async create(body: CreateCategoryDto): Promise<Category> {
    await this.assertNameAvailable(body.name);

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

    if (body.name && body.name !== category.name) {
      await this.assertNameAvailable(body.name);
    }

    this.categoryRepository.merge(category, body);

    return this.categoryRepository.save(category);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);

    // news.categoryId bu kategoriyi gösteren haberler varken silmeye
    // çalışmak foreign key hatasına (500) yol açar; önceden anlamlı bir 409.
    const newsCount = await this.newsRepository.count({
      where: { category: { id } },
    });

    if (newsCount > 0) {
      throw new ConflictException(
        `Bu kategoride ${newsCount} haber var; silmeden önce haberleri başka bir kategoriye taşıyın`,
      );
    }

    await this.categoryRepository.remove(category);
  }

  private async assertNameAvailable(name: string): Promise<void> {
    const existing = await this.categoryRepository.findOneBy({ name });

    if (existing) {
      throw new ConflictException('Bu isimde bir kategori zaten var');
    }
  }
}
