import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { NewsArticle } from '../../news/entities/news.entity';

@Entity('comments')
export class Comment {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  content!: string;

  @ManyToOne(() => User)
  author!: User;

  @ManyToOne(() => NewsArticle, { onDelete: 'CASCADE' })
  news!: NewsArticle;

  @CreateDateColumn()
  createdAt!: Date;
}
