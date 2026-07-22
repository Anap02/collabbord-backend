import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

import { PrismaService } from '../prisma/prisma.service';
import { WebsocketGateway } from '../websocket/websocket.gateway';
import { GITHUB_SYNC_DEAD_LETTER_QUEUE, GITHUB_SYNC_QUEUE } from '../queue/queue.constants';
import { GithubIssue } from './github-issue.interface';

export interface GithubSyncJobPayload {
  inboxEventId: number;
}

@Processor(GITHUB_SYNC_QUEUE)
export class GithubSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(GithubSyncProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly websocketGateway: WebsocketGateway,
    @InjectQueue(GITHUB_SYNC_DEAD_LETTER_QUEUE)
    private readonly deadLetterQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<GithubSyncJobPayload>) {
    const { inboxEventId } = job.data;

    const event = await this.prisma.inboxEvent.findUnique({
      where: { id: inboxEventId },
    });

    if (!event) {
      this.logger.warn(`InboxEvent ${inboxEventId} nu mai exista, ignor jobul`);
      return { skipped: true };
    }

   
    if (event.status === 'PROCESSED') {
      return { skipped: true, reason: 'already processed' };
    }

    const externalRef = `${event.source}:${event.externalId}`;

    
    const existingCard = await this.prisma.card.findUnique({
      where: { externalRef },
    });

    if (existingCard) {
      await this.markProcessed(inboxEventId);
      return { skipped: true, cardId: existingCard.id };
    }

    const issue = event.payload as unknown as GithubIssue;

    const card = await this.prisma.card.create({
      data: {
        title: issue.title,
        
        status: 'TODO',
        description: issue.body ? issue.body.slice(0, 2000) : null,
        boardId: event.boardId,
        externalRef,
      },
    });

    this.websocketGateway.notifyCardCreated(event.boardId, card);
    await this.markProcessed(inboxEventId);

    return { cardId: card.id };
  }

  private async markProcessed(inboxEventId: number) {
    await this.prisma.inboxEvent.update({
      where: { id: inboxEventId },
      data: { status: 'PROCESSED', processedAt: new Date() },
    });
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<GithubSyncJobPayload>, error: Error) {
    const attemptsMade = job.attemptsMade;
    const maxAttempts = job.opts.attempts ?? 1;

    this.logger.warn(
      `Job de sync GitHub #${job.id} a esuat (incercarea ${attemptsMade}/${maxAttempts}): ${error.message}`,
    );

    if (attemptsMade < maxAttempts) {
      return;
    }

    await this.deadLetterQueue.add('dead-github-sync-job', {
      originalJobId: job.id,
      inboxEventId: job.data.inboxEventId,
      error: error.message,
      failedAt: new Date().toISOString(),
    });

    await this.prisma.inboxEvent.update({
      where: { id: job.data.inboxEventId },
      data: { status: 'FAILED' },
    });
  }
}