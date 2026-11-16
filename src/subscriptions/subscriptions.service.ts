import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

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
    private planRepository: Repository<SubscriptionPlan>,

    @InjectRepository(UserSubscription)
    private userSubscriptionRepository: Repository<UserSubscription>,

    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    private paymentProvider: MockPaymentProvider,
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

  async getCurrentSubscription(
    userId: number,
  ): Promise<UserSubscription | null> {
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

  // Frontend yalnızca planı seçer. Ödemenin başarılı olup olmadığına her zaman
  // backend'deki provider karar verir; frontend'den success bilgisi alınmaz.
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

    const payment = this.paymentRepository.create({
      user,
      plan,
      status: chargeResult.success
        ? PaymentStatus.SUCCEEDED
        : PaymentStatus.FAILED,
      providerReference: chargeResult.reference,
    });

    // Önce ödeme denemesini kaydediyoruz. Başarısız ödemede abonelik oluşmaz.
    const savedPayment = await this.paymentRepository.save(payment);

    if (!chargeResult.success) {
      return savedPayment;
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + plan.durationInDays);

    const subscription = this.userSubscriptionRepository.create({
      user,
      plan,
      status: SubscriptionStatus.ACTIVE,
      startDate,
      endDate,
    });

    await this.userSubscriptionRepository.save(subscription);

    return savedPayment;
  }
}
