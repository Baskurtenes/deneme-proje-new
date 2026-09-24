import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { NewsArticle } from '../../news/entities/news.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  name!: string;

  // Bu kategoriye ait haberler.
  @OneToMany(() => NewsArticle, (newsArticle) => newsArticle.category)
  news!: NewsArticle[];
}
