import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NewsArticle } from '../news/entities/news.entity';
import { User } from '../users/entities/users.entity';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { SendgridEmailProvider } from './providers/sendgrid-email.provider';

@Module({
  imports: [TypeOrmModule.forFeature([NewsArticle, User])],
  controllers: [MailController],
  providers: [MailService, SendgridEmailProvider],
  // SendgridEmailProvider, şifremi unuttum akışında AuthenticationModule
  // tarafından da kullanılıyor.
  exports: [SendgridEmailProvider],
})
export class MailModule {}
