import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { CardStatus } from '@prisma/client';
import { WebsocketGateway } from '../websocket/websocket.gateway';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

interface ImportJobData {
  boardId: number;
  rows: {
    title: string;
    description?: string;
    assigneeEmail?: string;
  }[];
}

@Injectable()
@Processor('import')
export class ImportProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly websocketGateway: WebsocketGateway,
    @InjectQueue('import-failed') private readonly failedQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<ImportJobData>) {
    try {
    const { boardId, rows } = job.data;

    const batchSize = 10;

    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);

      for (const row of batch) {
        let assigneeId: number | undefined;

        if (row.assigneeEmail) {
          const user = await this.usersService.findByEmail(
            row.assigneeEmail,
          );

          if (user) {
            assigneeId = user.id;
          }
        }

        await this.prisma.card.create({
          data: {
            title: row.title,
            description: row.description,
            boardId,
            assigneeId,
            status: CardStatus.TODO,
          },
        });
      }

      const progress = Math.round(
        ((i + batch.length) / rows.length) * 100,
      );

      await job.updateProgress(progress);

      this.websocketGateway.notifyImportProgress(boardId, progress);
    }

    return {
      imported: rows.length,
    };
  } catch (error) {
    await this.failedQueue.add(
        'failed-import',
        {
          originalJobId: job.id,
          boardId: job.data.boardId,
          rows: job.data.rows,
          reason:
            error instanceof Error
              ? error.message
              : 'Unknown error',
        },
      );

      throw error;
  }
}
}