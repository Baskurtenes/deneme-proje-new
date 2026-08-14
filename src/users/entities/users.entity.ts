import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { New } from '../../news/entities/news.entity';
import { OneToMany } from 'typeorm';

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

  @OneToMany(() => New, (x) => x.author)
  writtenNews!: New[];
}
