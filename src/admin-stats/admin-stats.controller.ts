import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { AdminStatsService, AdminStats } from './admin-stats.service';
import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@ApiTags('admin')
@Controller('admin')
export class AdminStatsController {
  constructor(private readonly adminStatsService: AdminStatsService) {}

  @Roles(UserRole.ADMIN)
  @Get('stats')
  getStats(): Promise<AdminStats> {
    return this.adminStatsService.getStats();
  }
}
