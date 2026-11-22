import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';

import { NewsArticle } from '../../news/entities/news.entity';

@Entity('tags')
export class Tag {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  name!: string;

  @ManyToMany(() => NewsArticle, (news) => news.tags)
  news!: NewsArticle[];
}
