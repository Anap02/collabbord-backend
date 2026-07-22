import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { WebsocketGateway } from '../websocket/websocket.gateway';

@Injectable()
export class CardsService {
  constructor(
    private prisma: PrismaService,
    private websocketGateway: WebsocketGateway,
  ) {}

  async create(createCardDto: CreateCardDto) {
    const card = await this.prisma.card.create({
      data: createCardDto,
    });

    this.websocketGateway.notifyCardCreated(card.boardId, card);

    return card;
  }

  async findAll() {
    return this.prisma.card.findMany({
      include: {
        board: true,
      },
    });
  }

  async findByBoard(boardId: number) {
    return this.prisma.card.findMany({
      where: {
        boardId,
      },
      include: {
        board: true,
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  async findOne(id: number) {
    return this.prisma.card.findUnique({
      where: { id },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
    });
  }

  
  async update(id: number, updateCardDto: UpdateCardDto) {
    const existing = await this.prisma.card.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Card inexistent');
    }

    const statusChanged =
      updateCardDto.status !== undefined && updateCardDto.status !== existing.status;
    const titleChanged =
      updateCardDto.title !== undefined && updateCardDto.title !== existing.title;

    const card = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.card.update({
        where: { id },
        data: updateCardDto,
        include: {
          assignee: { select: { id: true, name: true, email: true } },
        },
      });

      
      if ((statusChanged || titleChanged) && updated.assignee) {
        await tx.outboxEvent.create({
          data: {
            type: 'card.status_or_title_changed',
            payload: {
              cardId: updated.id,
              boardId: updated.boardId,
              assigneeEmail: updated.assignee.email,
              assigneeName: updated.assignee.name,
              statusChanged,
              titleChanged,
              oldStatus: existing.status,
              newStatus: updated.status,
              oldTitle: existing.title,
              newTitle: updated.title,
            },
          },
        });
      }

      return updated;
    });

    this.websocketGateway.notifyCardUpdated(card.boardId, card);

    return card;
  }

  async remove(id: number) {
    const card = await this.prisma.card.delete({
      where: { id },
    });

    this.websocketGateway.notifyCardDeleted(card.boardId, card.id);

    return card;
  }
}