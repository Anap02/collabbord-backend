import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { TEST_QUEUE } from './queue.constants';

@Injectable()
export class QueueService {
  // The queue is injected, never instantiated with `new Queue(...)` by hand.
  constructor(@InjectQueue(TEST_QUEUE) private readonly testQueue: Queue) {}

  async addTestJob(message: string) {
    const job = await this.testQueue.add('ping', {
      message,
      enqueuedAt: new Date().toISOString(),
    });

    return { jobId: job.id };
  }

  async getJobStatus(jobId: string) {
    const job = await this.testQueue.getJob(jobId);

    if (!job) {
      return null;
    }

    return {
      id: job.id,
      state: await job.getState(),
      progress: job.progress,
      returnValue: job.returnvalue,
      failedReason: job.failedReason,
    };
  }
}