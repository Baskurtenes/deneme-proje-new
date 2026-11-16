import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UserActionsService } from './user-actions.service';
import { UserAction } from './entities/user-action.entity';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@ApiTags('user-actions')
@Controller('user-actions')
export class UserActionsController {
  constructor(private userActionsService: UserActionsService) {}

  // Tüm kullanıcıların aktivite geçmişi sadece admin'e açık.
  @Roles(UserRole.ADMIN)
  @Get()
  findAll(): Promise<UserAction[]> {
    return this.userActionsService.findAll();
  }

  @Get('me')
  findMyActions(@CurrentUser('userId') userId: number): Promise<UserAction[]> {
    return this.userActionsService.findActionsOfUser(userId);
  }
}
