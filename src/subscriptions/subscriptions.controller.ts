import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { SubscriptionsService } from './subscriptions.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { PurchasePlanDto } from './dto/purchase-plan.dto';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { UserSubscription } from './entities/user-subscription.entity';
import { Payment } from './entities/payment.entity';
import { CurrentUser } from '../authentication/decorators/current-user.decorator';
import { Roles } from '../authentication/decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';

@ApiTags('subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('plans')
  listPlans(): Promise<SubscriptionPlan[]> {
    return this.subscriptionsService.listActivePlans();
  }

  @Roles(UserRole.ADMIN)
  @Post('plans')
  createPlan(@Body() body: CreatePlanDto): Promise<SubscriptionPlan> {
    return this.subscriptionsService.createPlan(body);
  }

  @Get('me')
  getMySubscription(
    @CurrentUser('userId') userId: number,
  ): Promise<UserSubscription | null> {
    return this.subscriptionsService.getCurrentSubscription(userId);
  }

  @Post('purchase')
  purchase(
    @CurrentUser('userId') userId: number,
    @Body() body: PurchasePlanDto,
  ): Promise<Payment> {
    return this.subscriptionsService.purchasePlan(userId, body.planId);
  }
}
