import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { SubscriptionPlan } from './subscription-plan.entity';
import { PaymentStatus } from '../enums/payment-status.enum';

// Satın alma denemelerinin saklandığı yer.
@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User)
  user!: User;

  @ManyToOne(() => SubscriptionPlan)
  plan!: SubscriptionPlan;

  @Column({ type: 'enum', enum: PaymentStatus })
  status!: PaymentStatus;

  @Column({ nullable: true })
  providerReference?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
