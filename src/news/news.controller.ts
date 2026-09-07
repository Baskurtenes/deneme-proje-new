import { Body, Controller, Param } from '@nestjs/common';
import { Get, Post, Patch } from '@nestjs/common';
import { NewsService } from './news.service';
import { CreateNewDto } from './dto/create-news.dto';
import { UpdateNewDto } from './dto/update-news.dto';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';

@Controller('news')
export class NewsController {
  constructor(private newService: NewsService) {}

  // Tüm haberleri getir
  @Get()
  findAll() {
    return this.newService.findAll();
  }

  // Id'si verilen haberi getir.
  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.newService.findOne(Number(id));
  }

  // Yeni bir haber yarat. Ve CurrentUser() kullan.
  @Post()
  create(@Body() body: CreateNewDto, @CurrentUser('userId') authorId: number) {
    return this.newService.create(body, authorId);
  }

  // Haberin bilgilerinde değişiklik yapmak için.
  @Patch(':id')
  update(@Param('id') id: number, @Body() body: UpdateNewDto) {
    return this.newService.update(id, body);
  }
}
