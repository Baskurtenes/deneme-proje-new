import { Injectable, Logger } from '@nestjs/common';

export interface EmailSendResult {
  success: boolean;
  messageId: string;
}

// SendGrid'in REST API'sini (v3/mail/send) doğrudan fetch ile çağırıyor —
// market-data.service.ts'teki dış API çağrılarıyla aynı yaklaşım, ekstra bir
// SDK bağımlılığı eklemiyor. SENDGRID_API_KEY ve SENDGRID_FROM_EMAIL ortam
// değişkenleri ayarlanmadıysa gönderim başarısız döner (uygulamayı çökertmez).
@Injectable()
export class SendgridEmailProvider {
  private readonly logger = new Logger(SendgridEmailProvider.name);

  async send(
    to: string,
    subject: string,
    body: string,
  ): Promise<EmailSendResult> {
    const apiKey = process.env.SENDGRID_API_KEY;
    const fromEmail = process.env.SENDGRID_FROM_EMAIL;

    if (!apiKey || !fromEmail) {
      this.logger.warn(
        'SENDGRID_API_KEY / SENDGRID_FROM_EMAIL ayarlı değil, mail gönderilemedi.',
      );
      return { success: false, messageId: '' };
    }

    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: fromEmail },
        subject,
        content: [{ type: 'text/plain', value: body }],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      this.logger.error(`SendGrid ${response.status} döndü: ${errorBody}`);
    }

    return {
      success: response.ok,
      messageId: response.headers.get('x-message-id') ?? '',
    };
  }
}
