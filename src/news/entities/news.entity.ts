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

  @ManyToOne(() => User, (y) => y.writtenNews)
  author!: User;

  @ManyToMany(() => User, (b) => b.readNews)
  readers!: User[];

  @ManyToOne(() => Category, (category) => category.news)
  category!: Category;
}
