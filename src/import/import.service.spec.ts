import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { ImportService } from './import.service';

describe('ImportService', () => {
  let service: ImportService;

  const queueMock = {
    add: jest.fn().mockResolvedValue({
      id: '1',
    }),
  };

  const prismaMock = {
  importJob: {
    create: jest.fn().mockResolvedValue({
      id: 1,
    }),
  },
};
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImportService,
        {
          provide: getQueueToken('import'),
          useValue: queueMock,
        },
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<ImportService>(ImportService);

    jest.clearAllMocks();
  });

  it('acceptă un CSV valid și îl adaugă în coadă', async () => {
    const csv = [
      'title,description,assigneeEmail',
      'Task 1,Descriere,user@test.com',
    ].join('\n');

    const report = await service.validateCsv(
      1,
      Buffer.from(csv),
    );

    expect(report.validCount).toBe(1);
    expect(report.invalidCount).toBe(0);

    expect(queueMock.add).toHaveBeenCalledTimes(1);

    expect(report.jobId).toBe('1');
  });

  it('respinge un CSV fără title', async () => {
    const csv = [
      'title,description,assigneeEmail',
      ',Descriere,user@test.com',
    ].join('\n');

    const report = await service.validateCsv(
      1,
      Buffer.from(csv),
    );

    expect(report.validCount).toBe(0);
    expect(report.invalidCount).toBe(1);

    expect(queueMock.add).not.toHaveBeenCalled();
  });

  it('respinge email invalid', async () => {
    const csv = [
      'title,description,assigneeEmail',
      'Task,Descriere,nu-email',
    ].join('\n');

    const report = await service.validateCsv(
      1,
      Buffer.from(csv),
    );

    expect(report.invalidCount).toBe(1);

    expect(queueMock.add).not.toHaveBeenCalled();
  });

  it('validează fiecare rând independent', async () => {
    const csv = [
      'title,description,assigneeEmail',
      'Task 1,Descriere,user@test.com',
      ',Fără titlu,user@test.com',
      'Task 2,Descriere,',
    ].join('\n');

    const report = await service.validateCsv(
      1,
      Buffer.from(csv),
    );

    expect(report.totalRows).toBe(3);
    expect(report.validCount).toBe(2);
    expect(report.invalidCount).toBe(1);

    expect(queueMock.add).not.toHaveBeenCalled();
  });
});