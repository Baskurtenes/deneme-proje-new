import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';

import { NewsArticle } from '../../news/entities/news.entity';
import { UserRole } from '../enums/user-role.enum';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  firstName!: string;

  @Column()
  lastName!: string;

  @Column({ unique: true })
  email!: string;

  @Column({
    select: false,
  })
  password!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role!: UserRole;

  @OneToMany(() => NewsArticle, (newsArticle) => newsArticle.author)
  writtenNews!: NewsArticle[];

  @ManyToMany(() => NewsArticle, (newsArticle) => newsArticle.readers)
  @JoinTable({
    name: 'user_read_news',
  })
  // Kullanıcının kaydettiği/okuduğu haber listesi. Haberin toplam viewCount'u
  // bundan değil, her okumayı kaydeden UserAction kayıtlarından hesaplanır.
  readNews!: NewsArticle[];
}
