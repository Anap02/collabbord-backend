import { GithubPollerService } from './github-poller.service';

describe('GithubPollerService', () => {
  let prisma: any;
  let queue: any;
  let service: GithubPollerService;

  const issue = {
    id: 111,
    number: 1,
    title: 'Bug: ceva nu merge',
    body: 'descriere',
    html_url: 'https://github.com/owner/repo/issues/1',
  };

  beforeEach(() => {
    prisma = {
      board: { findUnique: jest.fn().mockResolvedValue({ id: 1 }) },
      inboxEvent: { create: jest.fn() },
    };
    queue = { add: jest.fn() };

    service = new GithubPollerService(prisma, queue);

    process.env.GITHUB_REPO = 'owner/repo';
    process.env.GITHUB_SYNC_BOARD_ID = '1';

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([issue]),
    }) as any;
  });

  it('scrie un eveniment nou in inbox si il pune in coada pentru procesare', async () => {
    prisma.inboxEvent.create.mockResolvedValue({ id: 5 });

    const result = await service.pollOnce();

    expect(prisma.inboxEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ source: 'github', externalId: '111', boardId: 1 }),
      }),
    );
    expect(queue.add).toHaveBeenCalledWith('process-inbox-event', { inboxEventId: 5 });
    expect(result).toEqual({ fetched: 1, newEvents: 1 });
  });

  it('nu creeaza un al doilea eveniment sau job daca issue-ul a mai fost vazut (idempotenta)', async () => {
    const duplicateError: any = new Error('Unique constraint failed');
    duplicateError.code = 'P2002';
    prisma.inboxEvent.create.mockRejectedValue(duplicateError);

    const result = await service.pollOnce();

    expect(queue.add).not.toHaveBeenCalled();
    expect(result).toEqual({ fetched: 1, newEvents: 0 });
  });

  it('ignora pull request-urile din raspunsul /issues', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([{ ...issue, pull_request: {} }]),
    }) as any;

    const result = await service.pollOnce();

    expect(prisma.inboxEvent.create).not.toHaveBeenCalled();
    expect(result).toEqual({ fetched: 0, newEvents: 0 });
  });

  it('VERIFICARE EXPLICITA: rulat de 2 ori la rand, a doua rulare nu creeaza niciun eveniment/job nou', async () => {
    
    prisma.inboxEvent.create.mockResolvedValueOnce({ id: 5 });

    const firstRun = await service.pollOnce();
    expect(firstRun).toEqual({ fetched: 1, newEvents: 1 });
    expect(queue.add).toHaveBeenCalledTimes(1);

    const duplicateError: any = new Error('Unique constraint failed');
    duplicateError.code = 'P2002';
    prisma.inboxEvent.create.mockRejectedValueOnce(duplicateError);

    const secondRun = await service.pollOnce();

    expect(secondRun).toEqual({ fetched: 1, newEvents: 0 });
   
    expect(queue.add).toHaveBeenCalledTimes(1);
  });
});