import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';

import {
  MostReadNews,
  NewsResponse,
  NewsService,
  PaginatedNews,
} from './news.service';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { SetCoverImageUrlDto } from './dto/set-cover-image-url.dto';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { Public } from '../authentication/decorators/public.decorator';
import { Roles } from '../authentication/decorators/roles.decorator';
import { JwtPayload } from '../authentication/interfaces/jwt-payload.interface';
import { UserRole } from '../users/enums/user-role.enum';
import { imageUploadOptions } from '../images/image-upload.options';

@ApiTags('news')
@Controller('news')
export class NewsController {
  constructor(private newsService: NewsService) {}

  // NOT: 'most-read', 'mine', 'pending' gibi sabit yollar ':id'den ÖNCE
  // tanımlanmalı; yoksa ':id' route'u "mine" kelimesini bir id sanar.

  @Public()
  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sort') sort?: 'newest' | 'oldest',
    @Query('categoryId') categoryId?: string,
    @Query('authorId') authorId?: string,
    @Query('search') search?: string,
  ): Promise<PaginatedNews> {
    return this.newsService.findAll({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      sort,
      categoryId: categoryId ? Number(categoryId) : undefined,
      authorId: authorId ? Number(authorId) : undefined,
      search,
    });
  }

  @Public()
  @Get('most-read')
  findMostRead(
    @Query('limit', new DefaultValuePipe(5), ParseIntPipe) limit: number,
    @Query('days', new DefaultValuePipe(7), ParseIntPipe) days: number,
  ): Promise<MostReadNews[]> {
    return this.newsService.findMostRead(limit, days);
  }

  @Get('mine')
  findMine(@CurrentUser('userId') userId: number): Promise<NewsResponse[]> {
    return this.newsService.findMine(userId);
  }

  @Roles(UserRole.ADMIN)
  @Get('pending')
  findPending(): Promise<NewsResponse[]> {
    return this.newsService.findPending();
  }

  // Herkese açık ama token varsa okunur: yazar/admin onay bekleyen haberini
  // görebilsin, okuma kaydı tutulabilsin, premium erişimi kontrol edilsin.
  @Public()
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() viewer: JwtPayload | undefined,
  ): Promise<NewsResponse> {
    return this.newsService.findOneForReader(id, viewer);
  }

  @Public()
  @Get(':id/related')
  findRelated(@Param('id', ParseIntPipe) id: number): Promise<NewsResponse[]> {
    return this.newsService.findRelated(id);
  }

  @Post()
  create(
    @Body() body: CreateNewsDto,
    @CurrentUser('userId') authorId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<NewsResponse> {
    return this.newsService.create(body, authorId, role);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateNewsDto,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<NewsResponse> {
    return this.newsService.update(id, body, userId, role);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id/publish')
  publish(@Param('id', ParseIntPipe) id: number): Promise<NewsResponse> {
    return this.newsService.publish(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id/reject')
  reject(@Param('id', ParseIntPipe) id: number): Promise<NewsResponse> {
    return this.newsService.reject(id);
  }

  @HttpCode(204)
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<void> {
    return this.newsService.remove(id, userId, role);
  }

  @Post(':id/cover-image')
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  uploadCoverImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<NewsResponse> {
    if (!file) {
      throw new BadRequestException('Görsel dosyası gönderilmedi');
    }

    return this.newsService.uploadCoverImage(id, file, userId, role);
  }

  // Dosya yüklemenin alternatifi: internette bulunan bir görselin linki.
  @Patch(':id/cover-image-url')
  setCoverImageUrl(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: SetCoverImageUrlDto,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<NewsResponse> {
    return this.newsService.setCoverImageUrl(id, body.url, userId, role);
  }

  @HttpCode(204)
  @Delete(':id/cover-image')
  async removeCoverImage(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<void> {
    await this.newsService.removeCoverImage(id, userId, role);
  }
}
