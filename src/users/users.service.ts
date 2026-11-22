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

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    return user;
  }

  async create(body: CreateUserDto): Promise<CreatedUser> {
    await this.assertEmailAvailable(body.email);

    const hashedPassword = await this.hashPassword(body.password);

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

  async update(
    id: number,
    body: UpdateUserDto,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<User> {
    const user = await this.findOne(id);

    this.assertCanModify(user, requestingUserId, requestingUserRole);

    const newEmail = body.email;

    if (newEmail && newEmail !== user.email) {
      await this.assertEmailAvailable(newEmail);
    }

    const updates: UpdateUserDto = { ...body };

    if (updates.password) {
      updates.password = await this.hashPassword(updates.password);
    }

    this.userRepository.merge(user, updates);
    await this.userRepository.save(user);

    return this.findOne(id);
  }

  async getReadHistory(userId: number): Promise<ReadHistoryItem[]> {
    const readActions =
      await this.userActionsService.findReadHistoryForUser(userId);

    const seenNewsIds = new Set<number>();
    const history: ReadHistoryItem[] = [];

    for (const readAction of readActions) {
      const news = readAction.news;

      const alreadyAdded = seenNewsIds.has(news.id);
      const isPublished = news.status === NewsStatus.PUBLISHED;

      if (alreadyAdded || !isPublished) {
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

    this.assertCanModify(user, requestingUserId, requestingUserRole);

    const imageUrl = await this.imagesService.save(file);

    return this.replaceProfileImage(user, imageUrl);
  }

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

  private async assertEmailAvailable(email: string): Promise<void> {
    const existingUser = await this.userRepository.findOneBy({ email });

    if (existingUser) {
      throw new ConflictException('Bu e-posta adresi zaten kullanılıyor');
    }
  }

  private hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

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
