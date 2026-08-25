import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { New } from '../../news/entities/news.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  name!: string;

  @OneToMany(() => New, (news) => news.category)
  news!: New[];
}
