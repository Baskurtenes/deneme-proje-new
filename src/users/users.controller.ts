// @Param('id') url içindeki id değişkenini alır.
// @Body ise istek gövdesinden veri alır.
// UserService kullandığımızdan importladık.
// Ayrıca Controller,Get,Post gibi decoratorler kullanıyoruz.
import { UsersService } from './users.service';
import { Get, Param, Post, Body } from '@nestjs/common';
import { Controller } from '@nestjs/common';

// Decorator içine users yazarak endpoint tarafında /users olarak ulaşılmasını sağladık.
@Controller('users')
export class UsersController {
  // Burada UserService kullanabilmek için constructor kullandık.
  userService: UsersService;

  constructor(userService: UsersService) {
    this.userService = userService;
  }
  // Burada endpointlerimizi yazmaya başlıyoruz. GET /users , GET /users/:id , POST /users
  // Get /users endpointini yazıyoruz.
  @Get()
  findAll() {
    return this.userService.findAll();
  }
  // Get /users/:id endpointini yazıyoruz.
  // Param ile id'yi kullanmaya başladık.
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(Number(id)); // Burada Number() ile değişkeni sayı tipine dönüştürdük.
  }
  // Post /users endpointini yazıyoruz.
  // Burada sıradaki id'ye eleman eklemesi yazıcaz.
  // Body bize istek gövdesindeki verileri almamıza yarayacak.
  // Mesela body.firstName gibi kullanımlarla içeriğe erişebiliriz.
  @Post()
  create(@Body() body: { firstName: string; lastName: string; email: string }) {
    return this.userService.create(body.firstName, body.lastName, body.email);
  }
}
