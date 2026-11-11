import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';

export const PROFILE_IMAGE_UPLOAD_DIR = join(
  process.cwd(),
  'public',
  'uploads',
  'avatars',
);
const UPLOAD_DIR = PROFILE_IMAGE_UPLOAD_DIR;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

// Profil fotoğrafı yüklemesi için ortak Multer ayarları — haberlerin kapak
// görseli yüklemesiyle (cover-image.multer-options.ts) aynı desen.
export const profileImageMulterOptions: MulterOptions = {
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
