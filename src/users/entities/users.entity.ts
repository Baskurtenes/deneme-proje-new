import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { New } from '../../news/entities/news.entity';
import { OneToMany } from 'typeorm';
import { ManyToMany, JoinTable } from 'typeorm';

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

  @OneToMany(() => New, (x) => x.author)
  writtenNews!: New[];

  @ManyToMany(() => New, (a) => a.readers)
  @JoinTable({
    name: 'user_read_news',
  })
  readNews!: New[];
}
