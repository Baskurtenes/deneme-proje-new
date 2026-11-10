import { Controller, Get } from '@nestjs/common';

import { UserActionsService } from './user-actions.service';
import { UserAction } from './entities/user-action.entity';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';

@Controller('user-actions')
export class UserActionsController {
  constructor(private userActionsService: UserActionsService) {}

  @Get()
  findAll(): Promise<UserAction[]> {
    return this.userActionsService.findAll();
  }

  @Get('me')
  findMyActions(@CurrentUser('userId') userId: number): Promise<UserAction[]> {
    return this.userActionsService.findActionsOfUser(userId);
  }
}
