import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { TagsService } from './tags.service';
import { Tag } from './entities/tag.entity';
import { Public } from '../authentication/decorators/public.decorator';

@ApiTags('tags')
@Controller('tags')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Public()
  @Get()
  findAll(): Promise<Tag[]> {
    return this.tagsService.findAll();
  }
}
