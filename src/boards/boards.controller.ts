import {
  Body,
  Controller,
  Get,
  Post,
  Req,
} from '@nestjs/common';

import { BoardsService } from './boards.service';
import { CreateBoardDto } from './dto/create-board.dto';
import { Param, Patch, Delete, ParseIntPipe } from '@nestjs/common';
import { UpdateBoardDto } from './dto/update-board.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { Request } from 'express';

@UseGuards(JwtAuthGuard)

@Controller('boards')
export class BoardsController {

  constructor(
    private boardsService: BoardsService,
  ){}

  @Post()
  create(
    @Body() createBoardDto:CreateBoardDto,
    @Req() req: Request & { user: { id: number } },
  ){

    return this.boardsService.create(
      createBoardDto,
      req.user.id,
    );

  }

  @Get()
  findAll(){

    return this.boardsService.findAll();

  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
) {
    return this.boardsService.findOne(id);
}


@Patch(':id')
update(
  @Param('id', ParseIntPipe) id: number,
  @Body() updateBoardDto: UpdateBoardDto,
) {
  return this.boardsService.update(
    id,
    updateBoardDto,
  );
}

@Delete(':id')
remove(
  @Param('id', ParseIntPipe) id: number,
) {
  return this.boardsService.remove(id);
}
}