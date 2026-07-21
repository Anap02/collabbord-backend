import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('import-failed')
export class FailedImportProcessor extends WorkerHost {

  async process(job: Job) {

    console.error(
      'Import failed permanently:',
      job.data,
    );

    return {};
  }
}