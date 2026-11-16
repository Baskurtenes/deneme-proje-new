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

  // Okunabilir link parçası: /haber/<slug>. Başlıktan + id'den üretilir ve
  // başlık sonradan değişse de aynı kalır (paylaşılan linkler bozulmasın).
  // nullable sadece eski kayıtlar için; NewsService açılışta onları doldurur.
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

  // Varsayılan PUBLISHED: bu kolon eklendiğinde mevcut haberler yayında
  // kalsın diye. Yeni haberlerin durumu her zaman NewsService'te açıkça
  // belirleniyor (yazar admin değilse PENDING).
  @Column({ type: 'enum', enum: NewsStatus, default: NewsStatus.PUBLISHED })
  status!: NewsStatus;

  // Yüklenen bir görsel için "/images/<id>", yapıştırılan bir link için o
  // linkin kendisi.
  @Column({ nullable: true, type: 'varchar' })
  coverImageUrl?: string | null;

  // Owning side — join table burada tanımlanıyor, Tag tarafı sadece okuyor.
  @ManyToMany(() => Tag, (tag) => tag.news)
  @JoinTable({ name: 'news_tags' })
  tags!: Tag[];

  @CreateDateColumn()
  createdAt!: Date;
}
