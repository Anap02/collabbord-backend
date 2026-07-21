import { IsDateString, IsEnum, IsInt, IsOptional } from 'class-validator';
import { CardStatus } from '@prisma/client';

export class UpdateCardDto {

  @IsOptional()
  title?: string;

  @IsOptional()
  description?: string;

  @IsOptional()
  @IsEnum(CardStatus)
  status?: CardStatus;

  @IsOptional()
  @IsInt()
  assigneeId?: number;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

}