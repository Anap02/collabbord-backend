import { NotFoundException } from '@nestjs/common';
import { CardsService } from './cards.service';

describe('CardsService.update (outbox pattern)', () => {
  let prisma: any;
  let websocketGateway: any;
  let service: CardsService;
  let tx: any;

  const existingCard = { id: 1, title: 'Card vechi', status: 'TODO', boardId: 10 };

  beforeEach(() => {
    tx = {
      card: { update: jest.fn() },
      outboxEvent: { create: jest.fn() },
    };

    prisma = {
      card: { findUnique: jest.fn().mockResolvedValue(existingCard) },
      $transaction: jest.fn((callback: any) => callback(tx)),
    };

    websocketGateway = { notifyCardUpdated: jest.fn() };
    service = new CardsService(prisma, websocketGateway);
  });

  it('scrie un eveniment in outbox cand statusul se schimba si cardul are assignee', async () => {
    tx.card.update.mockResolvedValue({
      ...existingCard,
      status: 'DONE',
      assignee: { id: 5, name: 'Ana', email: 'ana@test.com' },
    });

    await service.update(1, { status: 'DONE' } as any);

    expect(tx.outboxEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'card.status_or_title_changed',
          payload: expect.objectContaining({
            assigneeEmail: 'ana@test.com',
            statusChanged: true,
            titleChanged: false,
            oldStatus: 'TODO',
            newStatus: 'DONE',
          }),
        }),
      }),
    );
  });

  it('NU scrie niciun eveniment daca se schimba doar descrierea', async () => {
    tx.card.update.mockResolvedValue({
      ...existingCard,
      description: 'ceva nou',
      assignee: { id: 5, name: 'Ana', email: 'ana@test.com' },
    });

    await service.update(1, { description: 'ceva nou' } as any);

    expect(tx.outboxEvent.create).not.toHaveBeenCalled();
  });

  it('NU scrie niciun eveniment daca statusul se schimba dar cardul nu are assignee', async () => {
    tx.card.update.mockResolvedValue({ ...existingCard, status: 'DONE', assignee: null });

    await service.update(1, { status: 'DONE' } as any);

    expect(tx.outboxEvent.create).not.toHaveBeenCalled();
  });

  it('arunca 404 daca cardul nu exista', async () => {
    prisma.card.findUnique.mockResolvedValue(null);

    await expect(service.update(999, { status: 'DONE' } as any)).rejects.toThrow(
      NotFoundException,
    );
  });
});