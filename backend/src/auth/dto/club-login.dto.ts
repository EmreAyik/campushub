import { IsEmail, IsString } from 'class-validator';

export class ClubLoginDto {
  @IsEmail()
  adminEmail: string;

  @IsString()
  password: string;
}
