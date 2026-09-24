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

  // Şifrenin görünmemesi için select: false yapıyoruz.
  @Column({
    select: false,
  })
  password!: string;

  // Her kullanıcı oluşturulduğunda varsayılan rol USER olur.
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role!: UserRole;

  // Kullanıcının yazdığı haberler.
  @OneToMany(() => NewsArticle, (newsArticle) => newsArticle.author)
  writtenNews!: NewsArticle[];

  // Kullanıcının okuduğu haberler (many-to-many, ara tablo user_read_news'te tutuluyor).
  @ManyToMany(() => NewsArticle, (newsArticle) => newsArticle.readers)
  @JoinTable({
    name: 'user_read_news',
  })
  readNews!: NewsArticle[];
}
