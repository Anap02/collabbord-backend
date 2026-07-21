import { IsEmail, IsNotEmpty, IsOptional } from 'class-validator';


export class ImportCardRowDto {
  @IsNotEmpty({ message: 'title este obligatoriu' })
  title!: string;

  @IsOptional()
  description?: string;

  @IsOptional()
  @IsEmail({}, { message: 'assigneeEmail nu este un email valid' })
  assigneeEmail?: string;
}