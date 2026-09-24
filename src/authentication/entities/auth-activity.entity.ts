import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { AuthActionType } from '../enums/auth-action-type.enum';

// Kullanıcının giriş/çıkış geçmişini tutan log tablosu. Haber işlemleriyle
// (WRITE/READ/APPLAUSE, user-actions modülünde) ilgisi yok — bilerek ayrı
// tutuldu, çünkü ikisi farklı konular (kimlik doğrulama vs. haber aktivitesi).
@Entity('auth_activities')
export class AuthActivity {
  @PrimaryGeneratedColumn()
  id!: number;

  // Bu kayıt hangi kullanıcıya ait.
  @ManyToOne(() => User)
  user!: User;

  // login mi logout mu olduğu.
  @Column({ type: 'enum', enum: AuthActionType })
  actionType!: AuthActionType;

  // Kaydın ne zaman oluştuğu, TypeORM tarafından otomatik doldurulur.
  @CreateDateColumn()
  createdAt!: Date;
}
