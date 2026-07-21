import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { ImportController } from './import.controller';
import { ImportService } from './import.service';
import { ImportProcessor } from './import.processor';

import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from '../users/users.module';
import { WebsocketModule } from '../websocket/websocket.module';
import { FailedImportProcessor } from './failed-import.processor';

@Module({
  imports: [
    PrismaModule,
    UsersModule,
    WebsocketModule,

    BullModule.registerQueue({
      name: 'import',

      defaultJobOptions: {
        attempts: 3,

        backoff: {
          type: 'exponential',
          delay: 1000,
        },

        removeOnComplete: 100,

        removeOnFail: false,
      },
    },
      {name: 'import-failed', 

      },
  ),
  ],

  controllers: [ImportController],

  providers: [
    ImportService,
    ImportProcessor,
    FailedImportProcessor,
  ],
})
export class ImportModule {}