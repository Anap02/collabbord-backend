import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async send(to: string, subject: string, text: string) {
    const apiKey = process.env.SENDGRID_API_KEY;
    const from = process.env.SENDGRID_FROM_EMAIL;

    if (!apiKey || !from) {
      throw new Error(
        'SENDGRID_API_KEY / SENDGRID_FROM_EMAIL nu sunt configurate in .env',
      );
    }

    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: from },
        subject,
        content: [{ type: 'text/plain', value: text }],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`SendGrid a raspuns cu status ${response.status}: ${body}`);
    }

    this.logger.log(`Email trimis catre ${to}: "${subject}"`);
  }
}