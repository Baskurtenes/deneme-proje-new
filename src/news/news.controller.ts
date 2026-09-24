import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';

import { NewsService } from './news.service';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';

// Bu controller sadece HTTP isteklerini karşılayıp NewsService'e yönlendiriyor.
// Action kaydı (READ/WRITE/APPLAUSE) gibi iş mantığı burada YOK, hepsi
// news.service.ts'in içinde — controller sadece "hangi istek hangi metoda gider" kararını veriyor.
@Controller('news')
export class NewsController {
  constructor(private newsService: NewsService) {}

  // Tüm haberleri getir.
  @Get()
  findAll() {
    return this.newsService.findAll();
  }

  // Id'si verilen haberi getir. userId, READ kaydının kime ait olduğunu
  // belirlemek için service'e taşınıyor.
  @Get(':id')
  findOne(@Param('id') id: number, @CurrentUser('userId') userId: number) {
    return this.newsService.findOneAndRecordRead(Number(id), userId);
  }

  // Yeni bir haber yarat. Yazar, JWT'den (@CurrentUser) alınır.
  @Post()
  create(@Body() body: CreateNewsDto, @CurrentUser('userId') authorId: number) {
    return this.newsService.create(body, authorId);
  }

  // Bir haberi alkışla.
  @Post(':id/applause')
  applause(@Param('id') id: number, @CurrentUser('userId') userId: number) {
    return this.newsService.applause(Number(id), userId);
  }

  // Haberin bilgilerinde değişiklik yapmak için.
  @Patch(':id')
  update(@Param('id') id: number, @Body() body: UpdateNewsDto) {
    return this.newsService.update(id, body);
  }
}
