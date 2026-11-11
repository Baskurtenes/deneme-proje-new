import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';

export const COVER_IMAGE_UPLOAD_DIR = join(
  process.cwd(),
  'public',
  'uploads',
  'news',
);
const UPLOAD_DIR = COVER_IMAGE_UPLOAD_DIR;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

// Haber kapak görseli yüklemesi için ortak Multer ayarları. Dosyalar
// doğrudan public/uploads/news/ altına kaydediliyor — bu klasör zaten
// ServeStaticModule tarafından sunulan public/ kökünün içinde, bu yüzden
// yüklenen görsele ekstra bir route eklemeye gerek kalmıyor.
export const coverImageMulterOptions: MulterOptions = {
  storage: diskStorage({
    destination: (_request, _file, callback) => {
      if (!existsSync(UPLOAD_DIR)) {
        mkdirSync(UPLOAD_DIR, { recursive: true });
      }
      callback(null, UPLOAD_DIR);
    },
    filename: (_request, file, callback) => {
      callback(null, `${randomUUID()}${extname(file.originalname)}`);
    },
  }),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_request, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(
        new BadRequestException(
          'Sadece JPEG, PNG veya WEBP görsel yüklenebilir',
        ),
        false,
      );
      return;
    }
    callback(null, true);
  },
};
