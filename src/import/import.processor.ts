import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { CardStatus } from '@prisma/client';

@Injectable()
@Processor('import')
export class ImportProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {
    super();
  }

  async process(job: Job<any>) {
    const { boardId, rows } = job.data;

    const batchSize = 50;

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
    }

    return {
      imported: rows.length,
    };
  }
}