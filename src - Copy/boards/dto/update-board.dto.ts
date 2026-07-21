import { IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateBoardDto {

  @IsOptional()
  @IsNotEmpty()
  title!: string;

}