import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { UserSubscription } from './entities/user-subscription.entity';
import { Payment } from './entities/payment.entity';
import { User } from '../users/entities/users.entity';
import { SubscriptionsService } from './subscriptions.service';
import { SubscriptionsController } from './subscriptions.controller';
import { MockPaymentProvider } from './providers/mock-payment.provider';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SubscriptionPlan,
      UserSubscription,
      Payment,
      User,
    ]),
  ],
  controllers: [SubscriptionsController],
  // Bu projede tek ödeme sağlayıcısı olduğu için class'ı doğrudan inject etmek
  // string token + interface kullanımından daha kolay takip edilir.
  providers: [SubscriptionsService, MockPaymentProvider],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
