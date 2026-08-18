import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, IsUUID } from 'class-validator';
import { ModerationTargetType } from '../../entities/moderation-log.entity';

export class ModerationActionDto {
  @ApiProperty()
  @IsUUID()
  clubId: string;

  @ApiProperty({ enum: ModerationTargetType })
  @IsEnum(ModerationTargetType)
  targetType: ModerationTargetType;

  @ApiProperty()
  @IsString()
  targetId: string;
}
