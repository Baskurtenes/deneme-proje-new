import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

export interface PaymentChargeResult {
  success: boolean;
  reference: string;
}

@Injectable()
export class MockPaymentProvider {
  async charge(amount: number): Promise<PaymentChargeResult> {
    await new Promise((resolve) => setTimeout(resolve, 50));

    return {
      success: amount > 0,
      reference: `mock_${randomUUID()}`,
    };
  }
}
