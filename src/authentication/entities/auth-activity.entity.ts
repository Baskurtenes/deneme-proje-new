import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { AuthActionType } from '../enums/auth-action-type.enum';

@Entity('auth_activities')
export class AuthActivity {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User)
  user!: User;

  @Column({ type: 'enum', enum: AuthActionType })
  actionType!: AuthActionType;

  @CreateDateColumn()
  createdAt!: Date;
}
