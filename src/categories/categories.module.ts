import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Category } from './entities/category.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Category, NewsArticle])],
  providers: [CategoriesService],
  controllers: [CategoriesController],
})
export class CategoriesModule {}
