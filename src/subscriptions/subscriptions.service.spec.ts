import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { SubscriptionsService } from './subscriptions.service';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { UserSubscription } from './entities/user-subscription.entity';
import { Payment } from './entities/payment.entity';
import { SubscriptionStatus } from './enums/subscription-status.enum';
import { MockPaymentProvider } from './providers/mock-payment.provider';
import { User } from '../users/entities/users.entity';

describe('SubscriptionsService.hasActivePremiumAccess', () => {
  let service: SubscriptionsService;

  const userSubscriptionRepository = { findOne: jest.fn(), save: jest.fn() };

  function daysFromNow(days: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  }

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        SubscriptionsService,
        { provide: getRepositoryToken(SubscriptionPlan), useValue: {} },
        {
          provide: getRepositoryToken(UserSubscription),
          useValue: userSubscriptionRepository,
        },
        { provide: getRepositoryToken(Payment), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: MockPaymentProvider, useValue: {} },
      ],
    }).compile();

    service = moduleRef.get(SubscriptionsService);
  });

  it('hiç aboneliği olmayan kullanıcı premium erişemez', async () => {
    userSubscriptionRepository.findOne.mockResolvedValue(null);

    await expect(service.hasActivePremiumAccess(1)).resolves.toBe(false);
  });

  it('süresi dolmamış ACTIVE abonelik erişim verir', async () => {
    userSubscriptionRepository.findOne.mockResolvedValue({
      status: SubscriptionStatus.ACTIVE,
      endDate: daysFromNow(10),
    });

    await expect(service.hasActivePremiumAccess(1)).resolves.toBe(true);
  });

  it('süresi dolmuş abonelik erişim vermez ve EXPIRED olarak işaretlenir', async () => {
    const subscription = {
      status: SubscriptionStatus.ACTIVE,
      endDate: daysFromNow(-1),
    };
    userSubscriptionRepository.findOne.mockResolvedValue(subscription);

    await expect(service.hasActivePremiumAccess(1)).resolves.toBe(false);
    expect(subscription.status).toBe(SubscriptionStatus.EXPIRED);
    expect(userSubscriptionRepository.save).toHaveBeenCalled();
  });
});
