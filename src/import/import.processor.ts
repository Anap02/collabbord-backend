import { Processor, OnWorkerEvent, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { WebsocketGateway } from '../websocket/websocket.gateway';

import {
  CardStatus,
  ImportJobStatus,
} from '@prisma/client';

interface ImportJobData {
  boardId: number;
  importJobId: number;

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

    @InjectQueue('import-failed')
    private readonly failedQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<ImportJobData>) {
    const {
      boardId,
      rows,
      importJobId,
    } = job.data;

    try {
      await this.prisma.importJob.update({
        where: {
          id: importJobId,
        },
        data: {
          status: ImportJobStatus.RUNNING,
        },
      });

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

        await this.prisma.importJob.update({
          where: {
            id: importJobId,
          },
          data: {
            progress,
            importedRows: i + batch.length,
          },
        });

        this.websocketGateway.notifyImportProgress(
          boardId,
          progress,
        );
      }

      await this.prisma.importJob.update({
        where: {
          id: importJobId,
        },
        data: {
          status: ImportJobStatus.COMPLETED,
          progress: 100,
          importedRows: rows.length,
        },
      });

      return {
        imported: rows.length,
      };
    } catch (error) {
      await this.prisma.importJob.update({
        where: {
          id: importJobId,
        },
        data: {
          status: ImportJobStatus.FAILED,
        },
      });

      throw error;
    }
  }

  @OnWorkerEvent('failed')
async onFailed(job: Job<ImportJobData>, error: Error) {
  const attemptsMade = job.attemptsMade;
  const maxAttempts = job.opts.attempts ?? 1;

  if (attemptsMade < maxAttempts) {
    return;
  }

  await this.failedQueue.add('failed-import', {
    originalJobId: job.id,
    boardId: job.data.boardId,
    rows: job.data.rows,
    reason: error.message,
  });
}
}