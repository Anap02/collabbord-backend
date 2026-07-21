import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';
import { CardStatus } from '@prisma/client';

export class CreateCardDto {

  @IsNotEmpty()
  title!: string;

  @IsOptional()
  description?: string;

  @IsEnum(CardStatus)
  status!: CardStatus;

  @IsInt()
  boardId!: number;

  @IsOptional()
  @IsInt()
  assigneeId?: number;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

}