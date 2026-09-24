import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NewsArticle } from './entities/news.entity';
import { User } from '../users/entities/users.entity';
import { Category } from '../categories/entities/category.entity';
import { NewsService } from './news.service';
import { NewsController } from './news.controller';
import { UserActionsModule } from '../user-actions/user-actions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([NewsArticle, User, Category]),
    // Haber görüntülendiğinde/yazıldığında/alkışlandığında otomatik
    // action kaydı atmak için UserActionsService'e ihtiyacımız var.
    UserActionsModule,
  ],
  providers: [NewsService],
  controllers: [NewsController],
})
export class NewsModule {}
