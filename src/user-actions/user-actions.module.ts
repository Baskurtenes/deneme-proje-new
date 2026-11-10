import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserAction } from './entities/user-action.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { UserActionsService } from './user-actions.service';
import { UserActionsController } from './user-actions.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UserAction, User, NewsArticle])],
  providers: [UserActionsService],
  controllers: [UserActionsController],
  exports: [UserActionsService],
})
export class UserActionsModule {}
