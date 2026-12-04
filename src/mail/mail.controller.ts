import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { MailService, SendNewsMailResult } from './mail.service';
import { SendNewsMailDto } from './dto/send-news-mail.dto';
import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@ApiTags('admin')
@Controller('admin/mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  sendNewsMail(@Body() body: SendNewsMailDto): Promise<SendNewsMailResult> {
    return this.mailService.sendNewsToUsers(body.newsId, body.userIds);
  }
}
