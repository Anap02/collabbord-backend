import { Injectable } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ImportCardRowDto } from './dto/import-card-row.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { ImportJobStatus } from '@prisma/client';

export interface InvalidRow {
  row: number; 
  data: Record<string, string>;
  errors: string[];
}

export interface ImportReport {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  invalidRows: InvalidRow[];
  jobId?: string;
}

@Injectable()
export class ImportService {
   constructor(
    @InjectQueue('import')
    private readonly importQueue: Queue,
    private readonly prisma: PrismaService,
  ) {}
  
  async validateCsv(boardId: number,fileBuffer: Buffer): Promise<ImportReport> {
    const rows: Record<string, string>[] = parse(fileBuffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const invalidRows: InvalidRow[] = [];
    let validCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const rawRow = rows[i];

     
      const sanitizedRow = Object.fromEntries(
        Object.entries(rawRow).map(([key, value]) => [
          key,
          value === '' ? undefined : value,
        ]),
      );

      const rowAsDto = plainToInstance(ImportCardRowDto, sanitizedRow);
      const validationErrors = await validate(rowAsDto);

      if (validationErrors.length > 0) {
        invalidRows.push({
          row: i + 1,
          data: rawRow,
          errors: validationErrors.flatMap((error) =>
            Object.values(error.constraints ?? {}),
          ),
        });
      } else {
        validCount++;
      }
    }

        if (invalidRows.length > 0) {
      return {
        totalRows: rows.length,
        validCount,
        invalidCount: invalidRows.length,
        invalidRows,
      };
    }

       const importJob = await this.prisma.importJob.create({
         data: {
         boardId,
         status: ImportJobStatus.PENDING,
         totalRows: rows.length,
       },
});

      const job = await this.importQueue.add(
      'bulk-import',
      {
        boardId,
        rows,
        importJobId: importJob.id,
      },
      {
        attempts: 3,
      },
    );

    return {
      totalRows: rows.length,
      validCount,
      invalidCount: invalidRows.length,
      invalidRows,
       jobId: String(job.id),
    };
  }
}