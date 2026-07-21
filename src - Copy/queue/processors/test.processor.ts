import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { TEST_QUEUE } from '../queue.constants';

@Processor(TEST_QUEUE)
export class TestProcessor extends WorkerHost {
  private readonly logger = new Logger(TestProcessor.name);

  async process(job: Job<{ message: string; enqueuedAt: string }>) {
    this.logger.log(`Procesez jobul #${job.id}: ${JSON.stringify(job.data)}`);

    // Simulate a small amount of work so the job is visible as "active"
    // for a moment before completing (useful when demoing at Demo Day).
    await new Promise((resolve) => setTimeout(resolve, 500));

    return { ok: true, echoedMessage: job.data.message };
  }
}