import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

export interface PaymentChargeResult {
  success: boolean;
  reference: string;
}

@Injectable()
export class MockPaymentProvider {
  // Gerçek bir banka çağrısını taklit eder. Buradaki sonuç yalnızca backend'de
  // üretilir; kullanıcı request body ile ödemeyi başarılı gösteremez.
  async charge(amount: number): Promise<PaymentChargeResult> {
    await new Promise((resolve) => setTimeout(resolve, 50));

    return {
      success: amount > 0,
      reference: `mock_${randomUUID()}`,
    };
  }
}
