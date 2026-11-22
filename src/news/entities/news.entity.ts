import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { Category } from '../../categories/entities/category.entity';
import { Tag } from '../../tags/entities/tag.entity';
import { NewsStatus } from '../enums/news-status.enum';

@Entity('news')
export class NewsArticle {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  title!: string;

  @Column({ type: 'varchar', unique: true, nullable: true })
  slug!: string | null;

  @Column()
  body!: string;

  @ManyToOne(() => User, (user) => user.writtenNews)
  author!: User;

  @ManyToOne(() => Category, (category) => category.news)
  category!: Category;

  @Column({ default: false })
  isPremium!: boolean;

  @Column({ type: 'enum', enum: NewsStatus, default: NewsStatus.PUBLISHED })
  status!: NewsStatus;

  @Column({ nullable: true, type: 'varchar' })
  coverImageUrl?: string | null;

  @ManyToMany(() => Tag, (tag) => tag.news)
  @JoinTable({ name: 'news_tags' })
  tags!: Tag[];

  @CreateDateColumn()
  createdAt!: Date;
}
