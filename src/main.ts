import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function main() {
  const app = await NestFactory.create(AppModule);

  // Uygulama genelinde tüm DTO'ların (LoginDto, CreateNewsDto vs.)
  // otomatik doğrulanmasını sağlar.
  // whitelist: true            -> DTO'da tanımlı olmayan alanları isteğin body'sinden siler.
  // forbidNonWhitelisted: true -> DTO'da olmayan bir alan gönderilirse isteği tamamen reddeder.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(3000);
}

void main();
