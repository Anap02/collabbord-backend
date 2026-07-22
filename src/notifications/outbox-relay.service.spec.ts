import { OutboxRelayService } from './outbox-relay.service';

describe('OutboxRelayService', () => {
  let prisma: any;
  let emailService: any;
  let service: OutboxRelayService;

  const payload = {
    cardId: 1,
    boardId: 10,
    assigneeEmail: 'anapirvu687@gmail.com',
    assigneeName: 'Ana',
    statusChanged: true,
    titleChanged: false,
    oldStatus: 'TODO',
    newStatus: 'DONE',
    oldTitle: 'Card X',
    newTitle: 'Card X',
  };

  beforeEach(() => {
    prisma = { outboxEvent: { findMany: jest.fn(), update: jest.fn() } };
    emailService = { send: jest.fn() };
    service = new OutboxRelayService(prisma, emailService);
  });

  it('trimite emailul pentru fiecare eveniment PENDING si il marcheaza SENT', async () => {
    prisma.outboxEvent.findMany.mockResolvedValue([
      { id: 1, payload, attempts: 0 },
    ]);

    await service.relayPendingEvents();

    expect(emailService.send).toHaveBeenCalledWith(
      'anapirvu687@gmail.com',
      expect.stringContaining('Card X'),
      expect.stringContaining('TODO -> DONE'),
    );
    expect(prisma.outboxEvent.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: expect.objectContaining({ status: 'SENT' }),
      }),
    );
  });

  it('ramane PENDING si incrementeaza attempts daca trimiterea esueaza dar mai are incercari', async () => {
    prisma.outboxEvent.findMany.mockResolvedValue([
      { id: 1, payload, attempts: 1 },
    ]);
    emailService.send.mockRejectedValue(new Error('SendGrid indisponibil'));

    await service.relayPendingEvents();

    expect(prisma.outboxEvent.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'PENDING', attempts: 2 }),
      }),
    );
  });

  it('marcheaza FAILED dupa ce s-au epuizat toate incercarile', async () => {
    prisma.outboxEvent.findMany.mockResolvedValue([
      { id: 1, payload, attempts: 4 }, // a 5-a incercare = ultima
    ]);
    emailService.send.mockRejectedValue(new Error('SendGrid indisponibil'));

    await service.relayPendingEvents();

    expect(prisma.outboxEvent.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'FAILED', attempts: 5 }),
      }),
    );
  });
});