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

  @Column({ nullable: true, type: 'varchar' })
  profileImageUrl?: string | null;

  // Şifremi unuttum akışı için: token'ın kendisi değil, hash'i saklanır
  // (veritabanı sızarsa token'lar da ele geçmesin diye) ve 30 dakika sonra
  // geçersiz olur. select: false — normal sorgularda dönmesin.
  @Column({ type: 'varchar', nullable: true, select: false })
  passwordResetToken?: string | null;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  passwordResetExpiresAt?: Date | null;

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
