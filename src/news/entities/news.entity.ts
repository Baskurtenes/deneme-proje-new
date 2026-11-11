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

@Entity('news')
export class NewsArticle {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  title!: string;

  @Column()
  body!: string;

  @ManyToOne(() => User, (user) => user.writtenNews)
  author!: User;

  @ManyToMany(() => User, (user) => user.readNews)
  readers!: User[];

  @ManyToOne(() => Category, (category) => category.news)
  category!: Category;

  @Column({ default: false })
  isPremium!: boolean;

  // public/uploads/news/ altında saklanan dosyanın göreli yolu (örn.
  // "/uploads/news/xyz.jpg"). ServeStaticModule zaten public/ kökünü
  // sunduğu için ayrı bir dosya-servis mekanizması gerekmiyor.
  @Column({ nullable: true, type: 'varchar' })
  coverImageUrl?: string | null;

  // Owning side — join table burada tanımlanıyor, Tag tarafı sadece okuyor.
  @ManyToMany(() => Tag, (tag) => tag.news)
  @JoinTable({ name: 'news_tags' })
  tags!: Tag[];

  @CreateDateColumn()
  createdAt!: Date;
}
