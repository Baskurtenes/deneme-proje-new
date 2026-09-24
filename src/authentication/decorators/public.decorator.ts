import { SetMetadata } from '@nestjs/common';

// JwtAuthGuard'ın arayacağı "etiket ismi". İki dosyada da aynı string
// olduğu için Guard, decorator'ın bıraktığı etiketi bulabiliyor.
export const IS_PUBLIC_KEY = 'isPublic';

// @Public() bir endpoint'in üzerine konunca, o endpoint'e "isPublic: true"
// diye görünmez bir not bırakır. Kendisi hiçbir kontrol yapmaz — bu notu
// JwtAuthGuard okuyup token istemeden geçiş izni verir. Sadece login gibi,
// henüz JWT'si olmayan kullanıcıların erişmesi gereken endpoint'lerde kullanılır.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
