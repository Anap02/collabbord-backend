import { Controller, Get, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { GithubPollerService } from './github-poller.service';

@UseGuards(JwtAuthGuard)
@Controller('github-sync')
export class GithubSyncController {
  constructor(
    private readonly poller: GithubPollerService,
    private readonly prisma: PrismaService,
  ) {}

  
  @Post('run')
  async run() {
    return this.poller.pollOnce();
  }

  
  @Get('inbox-events')
  async inboxEvents() {
    return this.prisma.inboxEvent.findMany({
      orderBy: { receivedAt: 'desc' },
      take: 50,
    });
  }
}