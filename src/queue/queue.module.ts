import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';
import { TestProcessor } from './processors/test.processor';
import { TEST_QUEUE } from './queue.constants';


@Module({
  imports: [
    // Connection to Redis, shared by every queue registered below.
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    // 'test' queue: only used to prove the BullMQ + Redis wiring works
    // end to end (Săptămâna 1). The real queues (bulk import, github-sync)
    // are registered the same way in their own modules in Săptămâna 2/3.
    BullModule.registerQueue({
      name: TEST_QUEUE,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 100,
        removeOnFail: false,
      },
    }),
  ],
  controllers: [QueueController],
  providers: [QueueService, TestProcessor],
  exports: [BullModule],
})
export class QueueModule {}