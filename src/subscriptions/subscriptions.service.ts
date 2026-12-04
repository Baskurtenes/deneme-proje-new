import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { UserSubscription } from './entities/user-subscription.entity';
import { Payment } from './entities/payment.entity';
import { User } from '../users/entities/users.entity';
import { CreatePlanDto } from './dto/create-plan.dto';
import { SubscriptionStatus } from './enums/subscription-status.enum';
import { PaymentStatus } from './enums/payment-status.enum';
import { MockPaymentProvider } from './providers/mock-payment.provider';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    @InjectRepository(UserSubscription)
    private readonly userSubscriptionRepository: Repository<UserSubscription>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly paymentProvider: MockPaymentProvider,
    private readonly dataSource: DataSource,
  ) {}

  listActivePlans(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find({ where: { isActive: true } });
  }

  async createPlan(body: CreatePlanDto): Promise<SubscriptionPlan> {
    const existing = await this.planRepository.findOneBy({ name: body.name });

    if (existing) {
      throw new ConflictException('Bu isimde bir plan zaten var');
    }

    const plan = this.planRepository.create({
      name: body.name,
      price: body.price.toFixed(2),
      durationInDays: body.durationInDays,
    });

    return this.planRepository.save(plan);
  }

  getCurrentSubscription(userId: number): Promise<UserSubscription | null> {
    return this.userSubscriptionRepository.findOne({
      where: { user: { id: userId } },
      relations: { plan: true },
      order: { createdAt: 'DESC' },
    });
  }

  async hasActivePremiumAccess(userId: number): Promise<boolean> {
    const subscription = await this.getCurrentSubscription(userId);

    if (!subscription) {
      return false;
    }

    const isExpired = subscription.endDate <= new Date();

    if (isExpired) {
      if (subscription.status === SubscriptionStatus.ACTIVE) {
        subscription.status = SubscriptionStatus.EXPIRED;
        await this.userSubscriptionRepository.save(subscription);
      }

      return false;
    }

    return subscription.status === SubscriptionStatus.ACTIVE;
  }

  async purchasePlan(userId: number, planId: number): Promise<Payment> {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    const plan = await this.planRepository.findOneBy({
      id: planId,
      isActive: true,
    });

    if (!plan) {
      throw new NotFoundException('Plan bulunamadı veya aktif değil');
    }

    const chargeResult = await this.paymentProvider.charge(Number(plan.price));

    let paymentStatus = PaymentStatus.FAILED;

    if (chargeResult.success) {
      paymentStatus = PaymentStatus.SUCCEEDED;
    }

    const payment = this.paymentRepository.create({
      user,
      plan,
      status: paymentStatus,
      providerReference: chargeResult.reference,
    });

    return this.dataSource.transaction(async (manager) => {
      const savedPayment = await manager.save(payment);

      if (chargeResult.success) {
        const subscription = this.buildActiveSubscription(user, plan);
        await manager.save(subscription);
      }

      return savedPayment;
    });
  }

  private buildActiveSubscription(
    user: User,
    plan: SubscriptionPlan,
  ): UserSubscription {
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.durationInDays);

    return this.userSubscriptionRepository.create({
      user,
      plan,
      status: SubscriptionStatus.ACTIVE,
      startDate,
      endDate,
    });
  }
}
