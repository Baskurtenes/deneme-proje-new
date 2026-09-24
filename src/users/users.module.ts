import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from './entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  // UsersService hem User hem NewsArticle repository'sini kullanıyor
  // (okuma listesi ilişkisi için), ikisini de bu modüle tanıtıyoruz.
  imports: [TypeOrmModule.forFeature([User, NewsArticle])],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
