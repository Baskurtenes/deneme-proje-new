import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Satın alınabilecek abonelik planları
@Entity('subscription_plans')
export class SubscriptionPlan {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  name!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: string;

  @Column({ type: 'int' })
  durationInDays!: number;

  @Column({ default: true })
  isActive!: boolean;
}
