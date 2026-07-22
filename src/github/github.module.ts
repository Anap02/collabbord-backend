import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { PrismaModule } from '../prisma/prisma.module';
import { WebsocketModule } from '../websocket/websocket.module';
import { GithubPollerService } from './github-poller.service';
import { GithubSyncProcessor } from './github-sync.processor';
import { GithubSyncController } from './github-sync.controller';
import { GITHUB_SYNC_DEAD_LETTER_QUEUE, GITHUB_SYNC_QUEUE } from '../queue/queue.constants';

@Module({
  imports: [
    PrismaModule,
    WebsocketModule,
    
    // once app-wide) - @Cron here works as soon as that's loaded.
    BullModule.registerQueue(
      {
        name: GITHUB_SYNC_QUEUE,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: false,
        },
      },
      {
        
        name: GITHUB_SYNC_DEAD_LETTER_QUEUE,
      },
    ),
  ],
  controllers: [GithubSyncController],
  providers: [GithubPollerService, GithubSyncProcessor],
})
export class GithubModule {}