import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { QueueService } from './queue.service';

@UseGuards(JwtAuthGuard)
@Controller('queue/test')
export class QueueController {
  constructor(private readonly queueService: QueueService) {}

 
  @Post()
  async enqueue(@Body('message') message: string) {
    if (!message) {
      throw new BadRequestException('message este obligatoriu');
    }

    return this.queueService.addTestJob(message);
  }

  
  @Get(':jobId')
  async status(@Param('jobId') jobId: string) {
    const status = await this.queueService.getJobStatus(jobId);

    if (!status) {
      throw new NotFoundException('Job inexistent');
    }

    return status;
  }
}