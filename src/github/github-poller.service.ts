import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import { PrismaService } from '../prisma/prisma.service';
import { GITHUB_SYNC_QUEUE } from '../queue/queue.constants';
import { GithubIssue } from './github-issue.interface';

@Injectable()
export class GithubPollerService {
  private readonly logger = new Logger(GithubPollerService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(GITHUB_SYNC_QUEUE) private readonly githubSyncQueue: Queue,
  ) {}

  
  @Cron(CronExpression.EVERY_MINUTE)
  async handleCron() {
    if (!process.env.GITHUB_REPO || !process.env.GITHUB_SYNC_BOARD_ID) {
      return;
    }

    await this.pollOnce();
  }

  
  async pollOnce() {
    const repo = process.env.GITHUB_REPO as string;
    const boardId = Number(process.env.GITHUB_SYNC_BOARD_ID);

    const board = await this.prisma.board.findUnique({ where: { id: boardId } });
    if (!board) {
      this.logger.warn(
        `GITHUB_SYNC_BOARD_ID=${boardId} nu exista, sar peste polling`,
      );
      return { fetched: 0, newEvents: 0 };
    }

    const issues = await this.fetchOpenIssues(repo);
    let newEvents = 0;

    for (const issue of issues) {
      const { created } = await this.writeInboxEvent(boardId, issue);
      if (created) {
        newEvents++;
      }
    }

    this.logger.log(
      `Poll GitHub ${repo}: ${issues.length} issues gasite, ${newEvents} evenimente noi`,
    );

    return { fetched: issues.length, newEvents };
  }

  private async fetchOpenIssues(repo: string): Promise<GithubIssue[]> {
    const token = process.env.GITHUB_TOKEN;
    const url = `https://api.github.com/repos/${repo}/issues?state=open&per_page=50`;

    const response = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'X-GitHub-Api-Version': '2022-11-28', },
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`GitHub ${response.status}: ${body}`);
      throw new Error(`GitHub API a raspuns cu status ${response.status}`);
    }

    const issues = (await response.json()) as GithubIssue[];

   
    return issues.filter((issue) => !issue.pull_request);
  }

  
  private async writeInboxEvent(boardId: number, issue: GithubIssue) {
    const externalId = String(issue.id); 

    try {
      const event = await this.prisma.inboxEvent.create({
        data: {
          source: 'github',
          externalId,
          boardId,
          payload: issue as any,
        },
      });

      
      await this.githubSyncQueue.add('process-inbox-event', {
        inboxEventId: event.id,
      });

      return { created: true };
    } catch (error: any) {
      if (error.code === 'P2002') {
       
        return { created: false };
      }
      throw error;
    }
  }
}