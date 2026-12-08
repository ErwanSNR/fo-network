import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@fonetwork.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'password-kamu' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
