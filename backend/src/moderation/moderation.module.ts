import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModerationLog } from '../entities/moderation-log.entity';
import { Announcement } from '../entities/announcement.entity';
import { Comment } from '../entities/comment.entity';
import { ClubMessage } from '../entities/club-message.entity';
import { User } from '../entities/user.entity';
import { ModerationService } from './moderation.service';
import { ModerationController } from './moderation.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ModerationLog, Announcement, Comment, ClubMessage, User])],
  controllers: [ModerationController],
  providers: [ModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}
