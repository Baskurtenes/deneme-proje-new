import { Controller, Get, Header, Param } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

import { NewsPageService } from './news-page.service';
import { Public } from '../authentication/decorators/public.decorator';

@ApiExcludeController()
@Controller('haber')
export class NewsPageController {
  constructor(private readonly newsPageService: NewsPageService) {}

  @Public()
  @Get(':slug')
  @Header('Content-Type', 'text/html; charset=utf-8')
  render(@Param('slug') slug: string): Promise<string> {
    return this.newsPageService.render(slug);
  }
}
