import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

// Yüklenen görseller (haber kapağı, profil fotoğrafı) diskte değil burada,
// PostgreSQL'de saklanır. Render'ın diski geçici olduğu için dosyaya yazılan
// görseller her deploy'da kayboluyordu; veritabanı ise kalıcı.
@Entity('images')
export class Image {
  // Tahmin edilemesin diye sıralı sayı yerine uuid kullanılıyor.
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // bytea: PostgreSQL'in ham ikili veri (dosya içeriği) kolon tipi.
  @Column({ type: 'bytea' })
  data!: Buffer;

  @Column()
  mimeType!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
