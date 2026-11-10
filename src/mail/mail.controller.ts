import { Body, Controller, Post } from '@nestjs/common';

import { MailService, SendNewsMailResult } from './mail.service';
import { SendNewsMailDto } from './dto/send-news-mail.dto';
import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@Controller('admin/mail')
export class MailController {
  constructor(private mailService: MailService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  sendNewsMail(@Body() body: SendNewsMailDto): Promise<SendNewsMailResult> {
    return this.mailService.sendNewsToUsers(body.newsId, body.userIds);
  }
}
