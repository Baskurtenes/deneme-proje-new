import { Body, Controller, Param } from '@nestjs/common';
import { Get, Post, Patch } from '@nestjs/common';
import { NewsService } from './news.service';
import { CreateNewDto } from './dto/create-news.dto';
import { UpdateNewDto } from './dto/update-news.dto';

@Controller('news')
export class NewsController {
  newService: NewsService;
  constructor(newService: NewsService) {
    this.newService = newService;
  }

  @Get()
  findAll() {
    return this.newService.findAll();
  }
  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.newService.findOne(Number(id));
  }

  @Post()
  create(@Body() body: CreateNewDto) {
    return this.newService.create(body.title, body.body);
  }
  @Patch(':id')
  update(@Param('id') id: number, @Body() body: UpdateNewDto) {
    return this.newService.update(id, body);
  }
}
