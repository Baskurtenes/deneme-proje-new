import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

export interface EmailSendResult {
  success: boolean;
  messageId: string;
}

// MockPaymentProvider ile aynı mantık: gerçek bir SMTP sağlayıcısına bağlanmaz,
// sadece sunucu loglarına yazar. İleride gerçek bir sağlayıcıya (SendGrid,
// Resend, Nodemailer+SMTP) geçilecekse, tek yapılması gereken bu class'ın
// yerine aynı `send()` imzasına sahip gerçek bir provider koymak.
@Injectable()
export class MockEmailProvider {
  async send(
    to: string,
    subject: string,
    body: string,
  ): Promise<EmailSendResult> {
    await new Promise((resolve) => setTimeout(resolve, 50));

    console.log(`📧 [MOCK EMAIL] Kime: ${to} | Konu: ${subject}\n${body}\n`);

    return {
      success: Boolean(to),
      messageId: `mock_${randomUUID()}`,
    };
  }
}
