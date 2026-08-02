// Burada öncelikle @Module yani Decorator kullanacağımızdan onu import ettik.
// Daha sonra AppController ve AppService'yi getirdik.
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { TypeOrmModule } from '@nestjs/typeorm';

// Decorator içine parçalarımızı yazdık ki Nest.js tanısın.
// Modülün ayarları.
@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'postgres',
      database: 'deneme_proje_new',
    }),
  ], // Başka modülleri getirirr
  controllers: [AppController], // HTTP isteklerini karşılar.
  providers: [AppService], // İşi yapacak sınıfları sağlar
})
// Sınıfın ayarları.
export class AppModule {}
