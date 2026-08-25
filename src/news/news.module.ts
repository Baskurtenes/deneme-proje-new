import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { New } from './entities/news.entity';
import { User } from '../users/entities/users.entity';
import { NewsService } from './news.service';
import { NewsController } from './news.controller';
import { Category } from '../categories/entities/category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([New, User, Category])],
  providers: [NewsService],
  controllers: [NewsController],
})
export class NewsModule {}
