import {
  BadRequestException,
  Controller,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ImportService } from './import.service';


@UseGuards(JwtAuthGuard)
@Controller('boards/:boardId/import')
export class ImportController {
  constructor(private readonly importService: ImportService) {}

  
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @Param('boardId', ParseIntPipe) boardId: number,
    @UploadedFile() file: any,
  ) {
    if (!file) {
      throw new BadRequestException('Fișierul CSV este obligatoriu');
    }

    const report = await this.importService.validateCsv(boardId,file.buffer);

    return { boardId, ...report };
  }
}