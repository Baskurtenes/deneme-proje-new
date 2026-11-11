import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';

import { User } from './entities/users.entity';
import { PROFILE_IMAGE_UPLOAD_DIR } from './profile-image.multer-options';
import { NewsArticle } from '../news/entities/news.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRole } from './enums/user-role.enum';
import { UserActionsService } from '../user-actions/user-actions.service';

export interface CreatedUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,

    private userActionsService: UserActionsService,
  ) {}

  findAll(): Promise<User[]> {
    return this.userRepository.find();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    return user;
  }

  async create(body: CreateUserDto): Promise<CreatedUser> {
    const existingUser = await this.userRepository.findOneBy({
      email: body.email,
    });

    if (existingUser) {
      throw new ConflictException('Bu e-posta adresi zaten kullanılıyor');
    }

    const hashedPassword = await bcrypt.hash(body.password, 10);

    const user = this.userRepository.create({
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);

    return {
      id: savedUser.id,
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      email: savedUser.email,
    };
  }

  // Kullanıcının bilgilerini günceller.
  // Normal bir kullanıcı sadece kendi hesabını güncelleyebilir, ADMIN herkesi güncelleyebilir.
  async update(
    id: number,
    body: UpdateUserDto,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<User> {
    const user = await this.findOne(id);

    this.assertCanModify(user, requestingUserId, requestingUserRole);

    if (body.email && body.email !== user.email) {
      const existingUser = await this.userRepository.findOneBy({
        email: body.email,
      });

      if (existingUser) {
        throw new ConflictException('Bu e-posta adresi zaten kullanılıyor');
      }
    }

    // Controller'dan gelen DTO'yu değiştirmek yerine bir kopya üzerinde
    // çalışıyoruz. Böylece metodun dışarıdan görünmeyen bir yan etkisi olmaz.
    const updates: UpdateUserDto = { ...body };

    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }

    this.userRepository.merge(user, updates);

    return this.userRepository.save(user);
  }

  // Kullanıcının okuduğu haberler listesine yenisini ekler.
  async addNewsToReadList(userId: number, newsId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { readNews: true },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    const news = await this.newsRepository.findOneBy({ id: newsId });

    if (!news) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    user.readNews.push(news);

    return this.userRepository.save(user);
  }

  // Kullanıcının okuduğu haberlerin listesini getirir.
  async getReadNews(userId: number): Promise<NewsArticle[]> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { readNews: true },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı Bulunamadı');
    }

    return user.readNews;
  }

  // Profildeki "Okuduklarım" bölümü için: her GET /news/:id bir READ kaydı
  // yarattığından aynı haber birden fazla kez görünebilir — burada haber
  // başına sadece en son okuma anı tutularak tekilleştiriliyor (READ kayıtları
  // zaten en yeniden en eskiye sıralı geldiği için ilk görülen = en son okunan).
  async getReadHistory(userId: number): Promise<NewsArticle[]> {
    const readActions =
      await this.userActionsService.findReadHistoryForUser(userId);

    const seenNewsIds = new Set<number>();
    const history: NewsArticle[] = [];

    for (const action of readActions) {
      if (!seenNewsIds.has(action.news.id)) {
        seenNewsIds.add(action.news.id);
        history.push(action.news);
      }
    }

    return history;
  }

  // Dosya yükleme (multipart) veya harici bir link (URL) — ikisi de
  // profileImageUrl'e yazılıyor, news.service.ts'teki setCoverImage ile aynı mantık.
  async setProfileImage(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
    profileImageUrl: string,
  ): Promise<User> {
    const user = await this.findOne(id);

    this.assertCanModify(user, requestingUserId, requestingUserRole);

    await this.deleteProfileImageFile(user.profileImageUrl);
    user.profileImageUrl = profileImageUrl;

    return this.userRepository.save(user);
  }

  async removeProfileImage(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<User> {
    const user = await this.findOne(id);

    this.assertCanModify(user, requestingUserId, requestingUserRole);

    await this.deleteProfileImageFile(user.profileImageUrl);
    user.profileImageUrl = null;

    return this.userRepository.save(user);
  }

  // Eski profil fotoğrafı değiştirilirken/kaldırılırken diskteki dosyayı da
  // siler. Harici bir link ise (Google'dan yapıştırılmış bir URL) bizim
  // diskimizde silinecek bir dosya yok, o yüzden hiç denenmiyor.
  private async deleteProfileImageFile(
    profileImageUrl: string | null | undefined,
  ): Promise<void> {
    if (!profileImageUrl?.startsWith('/uploads/avatars/')) {
      return;
    }

    try {
      await unlink(join(PROFILE_IMAGE_UPLOAD_DIR, basename(profileImageUrl)));
    } catch {
      // dosya zaten yoksa veya silinemiyorsa akışı bozma
    }
  }

  // update()/setProfileImage()/removeProfileImage() aynı "kendisi veya ADMIN"
  // kuralını kullandığı için tek bir yerde tutuluyor.
  private assertCanModify(
    user: User,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): void {
    const isSelf = user.id === requestingUserId;
    const isAdmin = requestingUserRole === UserRole.ADMIN;

    if (!isSelf && !isAdmin) {
      throw new ForbiddenException(
        'Başka bir kullanıcının hesabını değiştiremezsiniz',
      );
    }
  }
}
