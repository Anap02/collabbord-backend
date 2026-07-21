import { Test, TestingModule } from '@nestjs/testing';
import { BoardsService } from './boards.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BoardsService', () => {
  let service: BoardsService;
  let prisma: { board: { create: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      board: {
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BoardsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BoardsService>(BoardsService);
  });

  it('creează board-ul cu owner-ul userului autentificat (nu hardcodat)', async () => {
    prisma.board.create.mockResolvedValue({
      id: 10,
      title: 'Sprint Board',
      ownerId: 42,
    });

    const result = await service.create({ title: 'Sprint Board' }, 42);

    expect(prisma.board.create).toHaveBeenCalledWith({
      data: { title: 'Sprint Board', ownerId: 42 },
    });
    expect(result.ownerId).toBe(42);
  });
});