import { Body, Controller, Patch } from '@nestjs/common';
import { Param } from '@nestjs/common';
import { Get, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UsersController {
  usersService: UsersService;
  constructor(userService: UsersService) {
    this.usersService = userService;
  }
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
    return this.usersService.create(body.firstName, body.lastName, body.email);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateUserDto) {
    return this.usersService.update(Number(id), body);
  }
}
