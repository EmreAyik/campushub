import { IsString, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { MembershipType } from '../../entities/club.entity';

export class CreateClubDto {
  @IsString()
  name: string;

  @IsString()
  category: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(MembershipType)
  membershipType: MembershipType;

  @IsString()
  adminEmail: string;

  @IsString()
  adminPassword: string;

  @IsOptional()
  @IsUUID()
  founderUserId?: string;
}
