import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';

import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { Comment } from './entities/comment.entity';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { Public } from '../authentication/decorators/public.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@Controller()
export class CommentsController {
  constructor(private commentsService: CommentsService) {}

  @Post('news/:newsId/comments')
  create(
    @Param('newsId', ParseIntPipe) newsId: number,
    @Body() body: CreateCommentDto,
    @CurrentUser('userId') userId: number,
  ): Promise<Comment> {
    return this.commentsService.create(newsId, userId, body);
  }

  @Public()
  @Get('news/:newsId/comments')
  findForNews(
    @Param('newsId', ParseIntPipe) newsId: number,
  ): Promise<Comment[]> {
    return this.commentsService.findForNews(newsId);
  }

  @HttpCode(204)
  @Delete('comments/:id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<void> {
    return this.commentsService.remove(id, userId, role);
  }
}
