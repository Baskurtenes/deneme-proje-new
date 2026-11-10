// En üstte olmalı: AppModule (ve içindeki process.env okumaları) import
// edilmeden ÖNCE .env dosyasındaki değerlerin process.env'e yüklenmiş olması
// gerekiyor. Lokal'de .env dosyası yoksa bu satır sessizce hiçbir şey yapmaz
// ve kod aynen eskisi gibi varsayılan değerlerle çalışır.
import 'dotenv/config';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function main() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Çoğu hosting servisi (Render, Railway vb.) uygulamanın kendi atadığı
  // PORT ortam değişkenini dinlemeni ister; lokalde PORT yoksa 3000 kullanılır.
  await app.listen(process.env.PORT ?? 3000);
}

void main();
