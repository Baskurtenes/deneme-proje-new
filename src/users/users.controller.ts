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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CreatedUser, UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { SetProfileImageUrlDto } from './dto/set-profile-image-url.dto';
import { User } from './entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { Public } from '../authentication/decorators/public.decorator';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { UserRole } from './enums/user-role.enum';
import { profileImageMulterOptions } from './profile-image.multer-options';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  findAll(): Promise<User[]> {
    return this.usersService.findAll();
  }

  // Dikkat: 'me' route'ları ':id' route'larından ÖNCE tanımlanmalı,
  // yoksa ':id' route'u "me" kelimesini bir id gibi yakalar.
  @Get('me')
  findMe(@CurrentUser('userId') userId: number): Promise<User> {
    return this.usersService.findOne(userId);
  }

  @Patch('me')
  updateMe(
    @Body() body: UpdateUserDto,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<User> {
    return this.usersService.update(userId, body, userId, role);
  }

  // Sadece kullanıcının kendi geçmişi — userId her zaman token'dan gelir,
  // başka bir kullanıcının okuma geçmişini görecek bir endpoint yok.
  @Get('me/read-history')
  getReadHistory(
    @CurrentUser('userId') userId: number,
  ): Promise<NewsArticle[]> {
    return this.usersService.getReadHistory(userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<User> {
    return this.usersService.findOne(id);
  }

  @Public()
  @Post()
  create(@Body() body: CreateUserDto): Promise<CreatedUser> {
    return this.usersService.create(body);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateUserDto,
    @CurrentUser('userId') currentUserId: number,
    @CurrentUser('role') currentUserRole: UserRole,
  ): Promise<User> {
    return this.usersService.update(id, body, currentUserId, currentUserRole);
  }

  @Post('me/read/:newsId')
  addNewsToReadList(
    @CurrentUser('userId') userId: number,
    @Param('newsId', ParseIntPipe) newsId: number,
  ): Promise<User> {
    return this.usersService.addNewsToReadList(userId, newsId);
  }

  @Get('me/read-news-list')
  getReadNews(@CurrentUser('userId') userId: number): Promise<NewsArticle[]> {
    return this.usersService.getReadNews(userId);
  }

  @Post(':id/profile-image')
  @UseInterceptors(FileInterceptor('image', profileImageMulterOptions))
  uploadProfileImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<User> {
    if (!file) {
      throw new BadRequestException('Görsel dosyası gönderilmedi');
    }

    return this.usersService.setProfileImage(
      id,
      userId,
      role,
      `/uploads/avatars/${file.filename}`,
    );
  }

  // Dosya yüklemenin alternatifi: internette bulunan bir görselin linkini
  // doğrudan profil fotoğrafı olarak kaydetmek.
  @Patch(':id/profile-image-url')
  setProfileImageUrl(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: SetProfileImageUrlDto,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<User> {
    return this.usersService.setProfileImage(id, userId, role, body.url);
  }

  @HttpCode(204)
  @Delete(':id/profile-image')
  async removeProfileImage(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<void> {
    await this.usersService.removeProfileImage(id, userId, role);
  }
}
