import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { New } from './entities/news.entity';
import { User } from '../users/entities/users.entity';
import { NewsService } from './news.service';
import { NewsController } from './news.controller';

@Module({
  imports: [TypeOrmModule.forFeature([New, User])],
  providers: [NewsService],
  controllers: [NewsController],
})
export class NewsModule {}
