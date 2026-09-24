import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  ManyToMany,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { Category } from '../../categories/entities/category.entity';

@Entity('news')
export class NewsArticle {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  title!: string;

  @Column()
  body!: string;

  // Haberi kim yazdı.
  @ManyToOne(() => User, (user) => user.writtenNews)
  author!: User;

  // Bu haberi hangi kullanıcılar okumuş (User entity'sindeki readNews'in karşılığı).
  @ManyToMany(() => User, (user) => user.readNews)
  readers!: User[];

  // Haberin hangi kategoriye ait olduğu.
  @ManyToOne(() => Category, (category) => category.news)
  category!: Category;
}
