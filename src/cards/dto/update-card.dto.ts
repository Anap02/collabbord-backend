import { IsEnum, IsOptional } from 'class-validator';
import { CardStatus } from '@prisma/client';

export class UpdateCardDto {

  @IsOptional()
  title?: string;

  @IsOptional()
  description?: string;

  @IsOptional()
  @IsEnum(CardStatus)
  status?: CardStatus;

}