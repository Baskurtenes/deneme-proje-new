import { Controller, Get, Param } from '@nestjs/common';

import { UserActionsService } from './user-actions.service';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

// Bu controller'da hiç @Post() yok — action kayıtları manuel oluşturulamaz.
// Sadece news.service.ts, ilgili işlem olduğunda (görüntüleme/yazma/
// alkışlama) UserActionsService.create()'i kendi içinden çağırır.
// Buradaki endpoint'ler sadece OKUMA (listeleme) içindir.
@Controller('user-actions')
export class UserActionsController {
  constructor(private userActionsService: UserActionsService) {}

  // Tüm action kayıtlarını listeler (Postman ile test etmek için).
  @Get()
  findAll() {
    return this.userActionsService.findAll();
  }

  // Giriş yapmış kullanıcının kendi action'larını listeler.
  @Get('me')
  findMyActions(@CurrentUser('userId') userId: number) {
    return this.userActionsService.findActionsOfUser(userId);
  }

  // Sadece ADMIN, başka bir kullanıcının action'larını görebilir.
  @Roles(UserRole.ADMIN)
  @Get('users/:userId/stats')
  findActionsOfOtherUser(@Param('userId') userId: string) {
    return this.userActionsService.findActionsOfUser(Number(userId));
  }
}
