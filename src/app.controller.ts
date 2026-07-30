// Önce Controller ve Get Decorator'lerini import ediyoruz.
// Daha sonra AppService'e yönlendirme yapmak için onu import ettik.
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

// Controller Decorator.
@Controller()
export class AppController {
  appService: AppService;

  // AppController constructor sayesinde AppService içindeki metotları kullanabilir.
  constructor(appService: AppService) {
    this.appService = appService;
  }
  // Get() isteği geldiğinde bu method çalışır.
  @Get()
  getHello(): string {
    return this.appService.getHello(); // Burada AppService'ten getHello() metodunu çağırıyor.
  }
}
