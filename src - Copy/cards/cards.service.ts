import { Injectable } from '@nestjs/common';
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
        id: "asc",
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

    const card = await this.prisma.card.update({

      where: { id },

      data: updateCardDto,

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