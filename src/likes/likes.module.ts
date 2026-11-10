import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Like } from './entities/like.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { LikesService } from './likes.service';
import { LikesController } from './likes.controller';
import { UserActionsModule } from '../user-actions/user-actions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Like, User, NewsArticle]),
    UserActionsModule,
  ],
  controllers: [LikesController],
  providers: [LikesService],
  exports: [LikesService],
})
export class LikesModule {}
