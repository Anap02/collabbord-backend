import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';

@Injectable()
export class CardsService {

  constructor(private prisma: PrismaService) {}

  async create(createCardDto: CreateCardDto) {

    return this.prisma.card.create({

      data: createCardDto,

    });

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

    return this.prisma.card.update({

      where: { id },

      data: updateCardDto,

    });

  }

  async remove(id: number) {

    return this.prisma.card.delete({

      where: { id },

    });

  }

}