// En üstte olmalı: AppModule (ve içindeki process.env okumaları) import
// edilmeden ÖNCE .env dosyasındaki değerlerin process.env'e yüklenmiş olması
// gerekiyor. Lokal'de .env dosyası yoksa bu satır sessizce hiçbir şey yapmaz
// ve kod aynen eskisi gibi varsayılan değerlerle çalışır.
import 'dotenv/config';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function main() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // API dokümantasyonu: /api/docs adresinde tüm endpoint'ler, istek/cevap
  // şekilleri ve "Authorize" butonuyla token girip deneme imkânı.
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Teknoloji Gündem API')
    .setDescription(
      'Haber, kullanıcı, yorum, beğeni ve premium abonelik uçları. ' +
        'Korumalı uçları denemek için önce /authentication/login ile token ' +
        'alın, sonra "Authorize" butonuna yapıştırın.',
    )
    .setVersion('2.0')
    .addBearerAuth()
    .addSecurityRequirements('bearer')
    .build();

  SwaggerModule.setup(
    'api/docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  // Çoğu hosting servisi (Render, Railway vb.) uygulamanın kendi atadığı
  // PORT ortam değişkenini dinlemeni ister; lokalde PORT yoksa 3000 kullanılır.
  await app.listen(process.env.PORT ?? 3000);
}

void main();
