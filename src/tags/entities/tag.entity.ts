import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';

import { NewsArticle } from '../../news/entities/news.entity';

@Entity('tags')
export class Tag {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  name!: string;

  // Inverse side — join table (news_tags) NewsArticle tarafında tanımlı.
  @ManyToMany(() => NewsArticle, (news) => news.tags)
  news!: NewsArticle[];
}
