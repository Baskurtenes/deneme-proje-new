import {
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';

import { LikesService } from './likes.service';
import { Like } from './entities/like.entity';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';

@Controller()
export class LikesController {
  constructor(private likesService: LikesService) {}

  @Post('news/:id/like')
  like(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
  ): Promise<Like> {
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
