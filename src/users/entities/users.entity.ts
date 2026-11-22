import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';

import { NewsArticle } from '../../news/entities/news.entity';
import { UserRole } from '../enums/user-role.enum';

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

  @Column({ nullable: true, type: 'varchar' })
  profileImageUrl?: string | null;

  @Column({ type: 'varchar', nullable: true, select: false })
  passwordResetToken?: string | null;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  passwordResetExpiresAt?: Date | null;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role!: UserRole;

  @OneToMany(() => NewsArticle, (newsArticle) => newsArticle.author)
  writtenNews!: NewsArticle[];
}
