import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NewsArticle } from './entities/news.entity';
import { User } from '../users/entities/users.entity';
import { Category } from '../categories/entities/category.entity';
import { NewsService } from './news.service';
import { NewsController } from './news.controller';
import { UserActionsModule } from '../user-actions/user-actions.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { LikesModule } from '../likes/likes.module';
import { CommentsModule } from '../comments/comments.module';
import { TagsModule } from '../tags/tags.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([NewsArticle, User, Category]),
    UserActionsModule,
    SubscriptionsModule,
    LikesModule,
    CommentsModule,
    TagsModule,
  ],
  providers: [NewsService],
  controllers: [NewsController],
})
export class NewsModule {}
