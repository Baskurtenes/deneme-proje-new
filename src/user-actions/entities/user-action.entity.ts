import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/users.entity';
import { NewsArticle } from '../../news/entities/news.entity';
import { ActionType } from '../enums/action-type.enum';

// Kullanıcıların haberlerle ilgili yaptığı işlemlerin (yazma, okuma,
// alkışlama) log tablosu. Her işlem yeni bir satır olarak eklenir,
// hiçbir satır güncellenmez/silinmez — tam bir aktivite günlüğü mantığı.
@Entity('user_actions')
export class UserAction {
  @PrimaryGeneratedColumn()
  id!: number;

  // Bu action'ı hangi kullanıcı yaptı.
  @ManyToOne(() => User)
  user!: User;

  // Ne tür bir işlem: write / read / applause.
  @Column({ type: 'enum', enum: ActionType })
  actionType!: ActionType;

  // Hangi haberle ilgili. Bu modüldeki tüm action'lar bir habere bağlı
  // olduğu için (write/read/applause) zorunlu tutuldu.
  @ManyToOne(() => NewsArticle)
  news!: NewsArticle;

  // Kaydın ne zaman oluştuğu, TypeORM tarafından otomatik doldurulur.
  @CreateDateColumn()
  createdAt!: Date;
}
