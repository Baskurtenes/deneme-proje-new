import {
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { LikeResult, LikesService } from './likes.service';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';

@ApiTags('likes')
@Controller()
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post('news/:id/like')
  like(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
  ): Promise<LikeResult> {
    return this.likesService.like(id, userId);
  }

  @HttpCode(204)
  @Delete('news/:id/like')
  unlike(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
  ): Promise<void> {
    return this.likesService.unlike(id, userId);
  }
}
