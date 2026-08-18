import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClubMessage } from '../entities/club-message.entity';
import { ClubMembership } from '../entities/club-membership.entity';
import { ClubRole } from '../entities/club-role.entity';
import { User } from '../entities/user.entity';
import { ModerationLog } from '../entities/moderation-log.entity';
import { ClubMessagesService } from './club-messages.service';
import { ClubMessagesController } from './club-messages.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ClubMessage, ClubMembership, ClubRole, User, ModerationLog])],
  controllers: [ClubMessagesController],
  providers: [ClubMessagesService],
})
export class ClubMessagesModule {}
