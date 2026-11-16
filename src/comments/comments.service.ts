import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Comment } from './entities/comment.entity';
import { User } from '../users/entities/users.entity';
import { PublicAuthor, toPublicAuthor } from '../users/public-author';
import { NewsArticle } from '../news/entities/news.entity';
import { NewsStatus } from '../news/enums/news-status.enum';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UserRole } from '../users/enums/user-role.enum';

// API'nin döndüğü yorum şekli: yorum sahibinin sadece herkese açık bilgileri.
export interface CommentResponse {
  id: number;
  content: string;
  createdAt: Date;
  author: PublicAuthor;
}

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
  ): Promise<CommentResponse> {
    // Sadece yayındaki haberlere yorum yapılabilir.
    const news = await this.newsRepository.findOneBy({
      id: newsId,
      status: NewsStatus.PUBLISHED,
    });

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

    return toCommentResponse(await this.commentRepository.save(comment));
  }

  // Yayında olmayan bir haberin yorumları boş liste olarak döner.
  async findForNews(newsId: number): Promise<CommentResponse[]> {
    const comments = await this.commentRepository.find({
      where: { news: { id: newsId, status: NewsStatus.PUBLISHED } },
      relations: { author: true },
      order: { createdAt: 'DESC' },
    });

    return comments.map(toCommentResponse);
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

function toCommentResponse(comment: Comment): CommentResponse {
  return {
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt,
    author: toPublicAuthor(comment.author),
  };
}
