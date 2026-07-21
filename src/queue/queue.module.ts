import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';
import { TestProcessor } from './processors/test.processor';
import { TEST_QUEUE } from './queue.constants';


@Module({
  imports: [
   
    BullModule.forRoot({
      connection: {
        host:'127.0.0.1',
        port: 6379,
      },
    }),
    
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