import { Job } from 'bullmq';
import { GithubSyncProcessor } from './github-sync.processor';

describe('GithubSyncProcessor', () => {
  let prisma: any;
  let websocketGateway: any;
  let deadLetterQueue: any;
  let processor: GithubSyncProcessor;

  const pendingEvent = {
    id: 1,
    source: 'github',
    externalId: '111',
    boardId: 10,
    status: 'PENDING',
    payload: { title: 'Bug', body: 'desc' },
  };

  beforeEach(() => {
    prisma = {
      inboxEvent: { findUnique: jest.fn(), update: jest.fn() },
      card: { findUnique: jest.fn(), create: jest.fn() },
    };
    websocketGateway = { notifyCardCreated: jest.fn() };
    deadLetterQueue = { add: jest.fn() };

    processor = new GithubSyncProcessor(prisma, websocketGateway, deadLetterQueue);
  });

  function makeJob(inboxEventId: number) {
    return { data: { inboxEventId } } as unknown as Job;
  }

  it('creaza un card dintr-un eveniment PENDING si il marcheaza PROCESSED', async () => {
    prisma.inboxEvent.findUnique.mockResolvedValue(pendingEvent);
    prisma.card.findUnique.mockResolvedValue(null);
    prisma.card.create.mockResolvedValue({ id: 99, title: 'Bug', boardId: 10 });

    const result = await processor.process(makeJob(1));

    expect(prisma.card.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ title: 'Bug', status: 'TODO', externalRef: 'github:111' }),
      }),
    );
    expect(websocketGateway.notifyCardCreated).toHaveBeenCalledWith(10, expect.objectContaining({ id: 99 }));
    expect(prisma.inboxEvent.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'PROCESSED' }) }),
    );
    expect(result).toEqual({ cardId: 99 });
  });

  it('nu creeaza un card daca evenimentul e deja PROCESSED (guard #1)', async () => {
    prisma.inboxEvent.findUnique.mockResolvedValue({ ...pendingEvent, status: 'PROCESSED' });

    const result = await processor.process(makeJob(1));

    expect(prisma.card.create).not.toHaveBeenCalled();
    expect(result).toEqual({ skipped: true, reason: 'already processed' });
  });

  it('nu creeaza un al doilea card daca unul exista deja pentru acelasi externalRef (guard #2)', async () => {
    prisma.inboxEvent.findUnique.mockResolvedValue(pendingEvent);
    prisma.card.findUnique.mockResolvedValue({ id: 5, externalRef: 'github:111' });

    const result = await processor.process(makeJob(1));

    expect(prisma.card.create).not.toHaveBeenCalled();
    expect(prisma.inboxEvent.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'PROCESSED' }) }),
    );
    expect(result).toEqual({ skipped: true, cardId: 5 });
  });

  it('trimite jobul in dead-letter queue doar dupa ultima incercare esuata', async () => {
    const job = {
      id: 'job-1',
      attemptsMade: 3,
      opts: { attempts: 3 },
      data: { inboxEventId: 1 },
    } as unknown as Job;

    await processor.onFailed(job, new Error('eroare retea'));

    expect(deadLetterQueue.add).toHaveBeenCalledTimes(1);
    expect(prisma.inboxEvent.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'FAILED' }) }),
    );
  });
});