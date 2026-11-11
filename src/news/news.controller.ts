import {
  BadRequestException,
  Body,
  Controller,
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

import { NewsService, PaginatedNews, NewsWithCounts } from './news.service';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { SetCoverImageUrlDto } from './dto/set-cover-image-url.dto';
import { NewsArticle } from './entities/news.entity';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { Public } from '../authentication/decorators/public.decorator';
import { UserRole } from '../users/enums/user-role.enum';
import { coverImageMulterOptions } from './cover-image.multer-options';

@Controller('news')
export class NewsController {
  constructor(private newsService: NewsService) {}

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
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number | undefined,
  ): Promise<NewsWithCounts> {
    return this.newsService.findOneAndRecordRead(id, userId);
  }

  @Public()
  @Get(':id/related')
  findRelated(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<NewsWithCounts[]> {
    return this.newsService.findRelated(id);
  }

  @Post()
  create(
    @Body() body: CreateNewsDto,
    @CurrentUser('userId') authorId: number,
  ): Promise<NewsArticle> {
    return this.newsService.create(body, authorId);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateNewsDto,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<NewsArticle> {
    return this.newsService.update(id, body, userId, role);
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
  @UseInterceptors(FileInterceptor('image', coverImageMulterOptions))
  uploadCoverImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<NewsArticle> {
    if (!file) {
      throw new BadRequestException('Görsel dosyası gönderilmedi');
    }

    return this.newsService.setCoverImage(
      id,
      userId,
      role,
      `/uploads/news/${file.filename}`,
    );
  }

  // Dosya yüklemenin alternatifi: kullanıcı internette bulduğu bir görselin
  // linkini yapıştırır, biz hiçbir dosya depolamadan direkt bu linki kaydederiz.
  @Patch(':id/cover-image-url')
  setCoverImageUrl(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: SetCoverImageUrlDto,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<NewsArticle> {
    return this.newsService.setCoverImage(id, userId, role, body.url);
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
