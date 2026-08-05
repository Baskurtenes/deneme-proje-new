import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('news')
export class New {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  title!: string;

  @Column()
  body!: string;
}
