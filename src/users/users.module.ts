import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from './entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserActionsModule } from '../user-actions/user-actions.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, NewsArticle]), UserActionsModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
