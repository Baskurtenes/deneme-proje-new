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
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { CreatedUser, ReadHistoryItem, UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { SetProfileImageUrlDto } from './dto/set-profile-image-url.dto';
import { User } from './entities/users.entity';
import { Public } from '../authentication/decorators/public.decorator';
import { Roles } from '../authentication/decorators/roles.decorator';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { UserRole } from './enums/user-role.enum';
import { imageUploadOptions } from '../images/image-upload.options';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  // Tüm kullanıcıların e-postaları sadece admin paneline açık.
  @Roles(UserRole.ADMIN)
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
  ): Promise<ReadHistoryItem[]> {
    return this.usersService.getReadHistory(userId);
  }

  @Roles(UserRole.ADMIN)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<User> {
    return this.usersService.findOne(id);
  }

  // Kayıt. Aynı IP'den dakikada en fazla 5 kayıt denemesi (toplu sahte hesap
  // açılmasına karşı).
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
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

  @Post(':id/profile-image')
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  uploadProfileImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<User> {
    if (!file) {
      throw new BadRequestException('Görsel dosyası gönderilmedi');
    }

    return this.usersService.uploadProfileImage(id, file, userId, role);
  }

  // Dosya yüklemenin alternatifi: internette bulunan bir görselin linki.
  @Patch(':id/profile-image-url')
  setProfileImageUrl(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: SetProfileImageUrlDto,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: UserRole,
  ): Promise<User> {
    return this.usersService.setProfileImageUrl(id, body.url, userId, role);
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
