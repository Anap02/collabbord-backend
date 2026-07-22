import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';

import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { CardStatusChangedPayload } from './outbox-event.types';

const MAX_ATTEMPTS = 5;
const BATCH_SIZE = 20;

@Injectable()
export class OutboxRelayService {
  private readonly logger = new Logger(OutboxRelayService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  
  @Interval(5000)
  async relayPendingEvents() {
    const pendingEvents = await this.prisma.outboxEvent.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      take: BATCH_SIZE,
    });

    for (const event of pendingEvents) {
      await this.relayOne(event);
    }
  }

  private async relayOne(event: { id: number; payload: unknown; attempts: number }) {
    const payload = event.payload as CardStatusChangedPayload;

    try {
      await this.emailService.send(
        payload.assigneeEmail,
        this.buildSubject(payload),
        this.buildBody(payload),
      );

      await this.prisma.outboxEvent.update({
        where: { id: event.id },
        data: { status: 'SENT', sentAt: new Date() },
      });
    } catch (error: any) {
      const attempts = event.attempts + 1;
      const outOfRetries = attempts >= MAX_ATTEMPTS;

      this.logger.warn(
        `Trimiterea emailului pentru outbox event #${event.id} a esuat ` +
          `(incercarea ${attempts}/${MAX_ATTEMPTS}): ${error.message}`,
      );

      await this.prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          attempts,
          errorMessage: error.message,
          status: outOfRetries ? 'FAILED' : 'PENDING',
        },
      });
    }
  }

  private buildSubject(payload: CardStatusChangedPayload) {
    return `[CollabBoard] Card actualizat: ${payload.newTitle}`;
  }

  private buildBody(payload: CardStatusChangedPayload) {
    const lines = [
      `Buna ${payload.assigneeName},`,
      '',
      `Cardul "${payload.newTitle}" a fost actualizat:`,
    ];

    if (payload.titleChanged) {
      lines.push(`- titlu: "${payload.oldTitle}" -> "${payload.newTitle}"`);
    }

    if (payload.statusChanged) {
      lines.push(`- status: ${payload.oldStatus} -> ${payload.newStatus}`);
    }

    lines.push('', '— CollabBoard');

    return lines.join('\n');
  }
}