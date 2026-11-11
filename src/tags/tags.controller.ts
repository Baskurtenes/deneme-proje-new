import { Controller, Get } from '@nestjs/common';

import { TagsService } from './tags.service';
import { Tag } from './entities/tag.entity';
import { Public } from '../authentication/decorators/public.decorator';

@Controller('tags')
export class TagsController {
  constructor(private tagsService: TagsService) {}

  @Public()
  @Get()
  findAll(): Promise<Tag[]> {
    return this.tagsService.findAll();
  }
}
