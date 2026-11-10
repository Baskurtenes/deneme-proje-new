import {
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { NewsArticle } from '../../news/entities/news.entity';

@Entity('likes')
@Unique(['user', 'news'])
export class Like {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user!: User;

  @ManyToOne(() => NewsArticle, { onDelete: 'CASCADE' })
  news!: NewsArticle;

  @CreateDateColumn()
  createdAt!: Date;
}
