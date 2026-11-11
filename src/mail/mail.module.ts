import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NewsArticle } from '../news/entities/news.entity';
import { User } from '../users/entities/users.entity';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { MockEmailProvider } from './providers/mock-email.provider';
import { SendgridEmailProvider } from './providers/sendgrid-email.provider';

@Module({
  imports: [TypeOrmModule.forFeature([NewsArticle, User])],
  controllers: [MailController],
  providers: [MailService, MockEmailProvider, SendgridEmailProvider],
  // SendgridEmailProvider, şifremi unuttum akışında AuthenticationModule
  // tarafından kullanılıyor — gerçek mail göndermesi gereken tek yer o.
  exports: [SendgridEmailProvider],
})
export class MailModule {}
