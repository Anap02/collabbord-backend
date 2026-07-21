import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';

@Injectable()
export class BoardsService {

  constructor(private prisma: PrismaService){}

  async create(createBoardDto: CreateBoardDto, ownerId: number){

    return this.prisma.board.create({

      data:{

        title:createBoardDto.title,

        ownerId,

      }

    });

  }

  async findAll(){

    return this.prisma.board.findMany();

  }

  async findOne(id: number) {
  return this.prisma.board.findUnique({
    where: {
      id,
    },
  });
}

async update(id: number, updateBoardDto: UpdateBoardDto) {
  return this.prisma.board.update({
    where: {
      id,
    },
    data: updateBoardDto,
  });
}

async remove(id: number) {

  await this.prisma.card.deleteMany({
    where: {
      boardId: id,
    },
  });

  return this.prisma.board.delete({
    where: {
      id,
    },
  });

}
}