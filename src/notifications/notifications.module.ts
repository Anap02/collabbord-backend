import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { EmailService } from './email.service';
import { OutboxRelayService } from './outbox-relay.service';

@Module({
  imports: [PrismaModule],
  providers: [EmailService, OutboxRelayService],
})
export class NotificationsModule {}