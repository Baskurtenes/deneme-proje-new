import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { memoryStorage } from 'multer';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

// Kapak görseli ve profil fotoğrafı yüklemelerinin ortak ayarları. Dosya
// diske yazılmaz, bellekte tutulur (file.buffer) ve ImagesService onu
// veritabanına kaydeder.
export const imageUploadOptions: MulterOptions = {
  storage: memoryStorage(),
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
