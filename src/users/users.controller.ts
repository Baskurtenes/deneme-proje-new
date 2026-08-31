import { Body, Controller, Patch } from '@nestjs/common';
import { Param } from '@nestjs/common';
import { Get, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(Number(id));
  }
  @Post()
  create(@Body() body: CreateUserDto) {
    return this.usersService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateUserDto) {
    return this.usersService.update(Number(id), body);
  }

  @Post(':userId/read/:newsId')
  markNewsAsRead(
    @Param('userId') userId: string,
    @Param('newsId') newsId: string,
  ) {
    return this.usersService.markNewsAsRead(Number(userId), Number(newsId));
  }

  @Get(':userId/read-news')
  getReadNews(@Param('userId') userId: string) {
    return this.usersService.getReadNews(Number(userId));
  }
}
