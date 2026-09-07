import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { New } from '../../news/entities/news.entity';
import { OneToMany } from 'typeorm';
import { ManyToMany, JoinTable } from 'typeorm';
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

  // Şifrenin görünmemesi için select: false yapıyoruz.
  @Column({
    select: false,
  })
  password!: string;

  // Her kullanıcı oluşturulduğunda varsayılan rol USER olur
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role!: UserRole;

  // Burada kullanıcıların yazdığı haberlerle olan ilişki var.
  @OneToMany(() => New, (x) => x.author)
  writtenNews!: New[];

  // Burada kullanıcının okuduğu haberlerle olan many to many ilişkisi var.
  // Ayrıca ara tablo olan join table burada oluşturuluyor.
  @ManyToMany(() => New, (a) => a.readers)
  @JoinTable({
    name: 'user_read_news',
  })
  readNews!: New[];
}
