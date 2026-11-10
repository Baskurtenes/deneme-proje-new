import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Comment } from './entities/comment.entity';
import { User } from '../users/entities/users.entity';
import { NewsArticle } from '../news/entities/news.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UserRole } from '../users/enums/user-role.enum';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private commentRepository: Repository<Comment>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,
  ) {}

  async create(
    newsId: number,
    userId: number,
    body: CreateCommentDto,
  ): Promise<Comment> {
    const news = await this.newsRepository.findOneBy({ id: newsId });

    if (!news) {
      throw new NotFoundException('Haber bulunamadı');
    }

    const author = await this.userRepository.findOneBy({ id: userId });

    if (!author) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const comment = this.commentRepository.create({
      content: body.content,
      author,
      news,
    });

    return this.commentRepository.save(comment);
  }

  findForNews(newsId: number): Promise<Comment[]> {
    return this.commentRepository.find({
      where: { news: { id: newsId } },
      relations: { author: true },
      order: { createdAt: 'DESC' },
    });
  }

  countForNews(newsId: number): Promise<number> {
    return this.commentRepository.count({ where: { news: { id: newsId } } });
  }

  async remove(
    commentId: number,
    requestingUserId: number,
    requestingUserRole: UserRole,
  ): Promise<void> {
    const comment = await this.commentRepository.findOne({
      where: { id: commentId },
      relations: { author: true },
    });

    if (!comment) {
      throw new NotFoundException('Yorum bulunamadı');
    }

    const isOwner = comment.author.id === requestingUserId;
    const isAdmin = requestingUserRole === UserRole.ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('Bu yorumu silemezsiniz');
    }

    await this.commentRepository.remove(comment);
  }
}
