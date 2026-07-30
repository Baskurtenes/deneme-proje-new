// Injectable'ı nest.js'ten getirir.
import { Injectable } from '@nestjs/common';

// Injectable bu sınıftan nesne oluşturup ihtiyaç olan yerlere verebilirsin diyor.
@Injectable()
export class AppService {
  // getHello() metodu parametre almayan string döndüren bir methodtur.
  getHello(): string {
    return 'Hello World!';
  }
}
