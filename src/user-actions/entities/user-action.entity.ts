import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { NewsArticle } from '../../news/entities/news.entity';
import { ActionType } from '../enums/action-type.enum';

@Entity('user_actions')
export class UserAction {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User)
  user!: User;

  @Column({ type: 'enum', enum: ActionType })
  actionType!: ActionType;

  @ManyToOne(() => NewsArticle, { onDelete: 'CASCADE' })
  news!: NewsArticle;

  @CreateDateColumn()
  createdAt!: Date;
}
