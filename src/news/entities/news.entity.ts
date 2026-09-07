import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/users.entity';
import { ManyToOne } from 'typeorm';
import { ManyToMany } from 'typeorm';
import { Category } from '../../categories/entities/category.entity';

@Entity('news')
export class New {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  title!: string;

  @Column()
  body!: string;

  // Haberler için yazar bilgisi.
  @ManyToOne(() => User, (y) => y.writtenNews)
  author!: User;

  // Haberi hangi kullanıcıların okuduğu bilgisi.
  @ManyToMany(() => User, (b) => b.readNews)
  readers!: User[];

  // Haberlerin hangi kategoriye ait olduğu bilgisi
  @ManyToOne(() => Category, (category) => category.news)
  category!: Category;
}
