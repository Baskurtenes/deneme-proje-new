// Burada öncelikle @Module yani Decorator kullanacağımızdan onu import ettik.
// Daha sonra AppController ve AppService'yi getirdik.
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';

// Decorator içine parçalarımızı yazdık ki Nest.js tanısın.
// Modülün ayarları.
@Module({
  imports: [UsersModule], // Başka modülleri getirirr
  controllers: [AppController], // HTTP isteklerini karşılar.
  providers: [AppService], // İşi yapacak sınıfları sağlar
})
// Sınıfın ayarları.
export class AppModule {}
