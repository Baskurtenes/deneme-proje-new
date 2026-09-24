import { Body, Controller, Patch } from '@nestjs/common';
import { Param } from '@nestjs/common';
import { Get, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Public } from '../authentication/decorators/public.decorator';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  // Tüm kullanıcıları listeler.
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  // Id'si verilen tek bir kullanıcıyı getirir.
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(Number(id));
  }

  // Kayıt (register) endpointi, henüz JWT'si olmayan kullanıcıların
  // erişebilmesi için public.
  @Public()
  @Post()
  create(@Body() body: CreateUserDto) {
    return this.usersService.create(body);
  }

  // Kullanıcının bilgilerini (isim, email, şifre) günceller.
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateUserDto) {
    return this.usersService.update(Number(id), body);
  }

  // Bir haberi, bir kullanıcının "okudum" listesine ekler
  // (many-to-many ilişki, users.entity.ts'teki readNews).
  @Post(':userId/read/:newsId')
  addNewsToReadList(
    @Param('userId') userId: string,
    @Param('newsId') newsId: string,
  ) {
    return this.usersService.addNewsToReadList(Number(userId), Number(newsId));
  }

  // Bir kullanıcının okuduğu haberlerin listesini getirir.
  @Get(':userId/read-news-list')
  getReadNews(@Param('userId') userId: string) {
    return this.usersService.getReadNews(Number(userId));
  }
}
