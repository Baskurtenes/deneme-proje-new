import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';

import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  // JWT'si olan tüm kullanıcılar kategorileri görebilir.
  @Get()
  findAll() {
    return this.categoriesService.findAll();
  }

  // Sadece ADMIN yeni kategori oluşturabilir.
  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() body: CreateCategoryDto) {
    return this.categoriesService.create(body);
  }

  // JWT'si olan kullanıcı,
  // kategori adına göre haberleri getirebilir.
  @Get(':name/news')
  findNewsByCategory(@Param('name') name: string) {
    return this.categoriesService.findNewsByCategory(name);
  }
}
