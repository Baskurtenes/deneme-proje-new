import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/users.entity';
import { ManyToOne } from 'typeorm';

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
}
