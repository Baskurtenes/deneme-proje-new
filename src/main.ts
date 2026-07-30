// Burada projeyi çalıştırabilmek için NestFactory import ettik.
// Ayrıca AppModule ile projenin içeriğini tanıtıyoruz.
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// Burada projeyi başlatacak olan main() fonksiyonunu yazdık.
async function main() {
  // Proje NestFactory.create ve AppModule kullanrak başlatılacak.
  const app = await NestFactory.create(AppModule);
  // Burada da app.listen ile 3000 portunda dinleme yapıyoruz.
  await app.listen(3000);
}
// Başlatıcı fonksiyon.
void main();
