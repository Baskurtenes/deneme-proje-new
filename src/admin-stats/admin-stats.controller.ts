import { Controller, Get } from '@nestjs/common';

import { AdminStatsService, AdminStats } from './admin-stats.service';
import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@Controller('admin')
export class AdminStatsController {
  constructor(private adminStatsService: AdminStatsService) {}

  @Roles(UserRole.ADMIN)
  @Get('stats')
  getStats(): Promise<AdminStats> {
    return this.adminStatsService.getStats();
  }
}
