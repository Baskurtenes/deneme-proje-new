import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from './entities/users.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRole } from './enums/user-role.enum';
import { UserActionsService } from '../user-actions/user-actions.service';
import { ImagesService } from '../images/images.service';
import { Category } from '../categories/entities/category.entity';
import { NewsStatus } from '../news/enums/news-status.enum';

export interface CreatedUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

// Profildeki "Okuduklarım" listesinin bir satırı. Haberin metni bilerek
// dahil değil: liste sadece başlık ve kategori gösteriyor.
export interface ReadHistoryItem {
  id: number;
  title: string;
  slug: string | null;
  category: Category;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    private userActionsService: UserActionsService,

    private imagesService: ImagesService,
  ) {}

  findAll(): Promise<User[]> {
    return this.userRepository.find({ order: { id: 'ASC' } });
  }

  // password kolonu entity'de select: false olduğu için buradan dönen
  // kullanıcıda şifre hash'i hiçbir zaman bulunmaz.
  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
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
    await this.userRepository.save(user);

    // save() az önce atadığımız şifre hash'ini de içeren nesneyi döner;
    // cevaba sızmasın diye kullanıcıyı veritabanından temiz şekilde okuyoruz.
    return this.findOne(id);
  }

  // Profildeki "Okuduklarım" bölümü için: her GET /news/:id bir READ kaydı
  // yarattığından aynı haber birden fazla kez görünebilir — burada haber
  // başına sadece en son okuma anı tutularak tekilleştiriliyor (READ kayıtları
  // zaten en yeniden en eskiye sıralı geldiği için ilk görülen = en son okunan).
  // Sonradan yayından kaldırılan haberler listede gösterilmez.
  async getReadHistory(userId: number): Promise<ReadHistoryItem[]> {
    const readActions =
      await this.userActionsService.findReadHistoryForUser(userId);

    const seenNewsIds = new Set<number>();
    const history: ReadHistoryItem[] = [];

    for (const { news } of readActions) {
      if (seenNewsIds.has(news.id) || news.status !== NewsStatus.PUBLISHED) {
        continue;
      }

      seenNewsIds.add(news.id);
      history.push({
        id: news.id,
        title: news.title,
        slug: news.slug,
        category: news.category,
      });
    }

    return history;
  }

  async uploadProfileImage(
    id: number,
    file: Express.Multer.File,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<User> {
    const user = await this.findOne(id);

    // Yetki kontrolü dosya kaydedilmeden ÖNCE yapılıyor.
    this.assertCanModify(user, requestingUserId, requestingUserRole);

    const imageUrl = await this.imagesService.save(file);

    return this.replaceProfileImage(user, imageUrl);
  }

  // Dosya yerine internette bulunan bir görselin linki.
  async setProfileImageUrl(
    id: number,
    imageUrl: string,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<User> {
    const user = await this.findOne(id);

    this.assertCanModify(user, requestingUserId, requestingUserRole);

    return this.replaceProfileImage(user, imageUrl);
  }

  async removeProfileImage(
    id: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<User> {
    const user = await this.findOne(id);

    this.assertCanModify(user, requestingUserId, requestingUserRole);

    await this.imagesService.removeByUrl(user.profileImageUrl);
    user.profileImageUrl = null;

    return this.userRepository.save(user);
  }

  private async replaceProfileImage(
    user: User,
    imageUrl: string,
  ): Promise<User> {
    await this.imagesService.removeByUrl(user.profileImageUrl);
    user.profileImageUrl = imageUrl;

    return this.userRepository.save(user);
  }

  // update() ve profil fotoğrafı işlemleri aynı "kendisi veya ADMIN" kuralını
  // kullandığı için tek bir yerde tutuluyor.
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
