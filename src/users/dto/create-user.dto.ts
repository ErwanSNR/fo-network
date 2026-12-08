import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({ example: 'Pak Wahyu' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'wahyu@fonetwork.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiProperty({ example: 'EDITOR', enum: Role })
  @IsEnum(Role)
  role!: Role;
}
