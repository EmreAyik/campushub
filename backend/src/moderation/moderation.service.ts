import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModerationLog, ModerationTargetType, ModerationAction } from '../entities/moderation-log.entity';
import { Announcement } from '../entities/announcement.entity';
import { Comment } from '../entities/comment.entity';
import { ClubMessage } from '../entities/club-message.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class ModerationService {
  constructor(
    @InjectRepository(ModerationLog) private logRepo: Repository<ModerationLog>,
    @InjectRepository(Announcement) private annRepo: Repository<Announcement>,
    @InjectRepository(Comment) private commentRepo: Repository<Comment>,
    @InjectRepository(ClubMessage) private msgRepo: Repository<ClubMessage>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  private async resolveAdminId(adminId: string): Promise<string | null> {
    const realUser = await this.userRepo.findOne({ where: { id: adminId } });
    return realUser ? adminId : null;
  }

  async hideContent(adminId: string, clubId: string, targetType: ModerationTargetType, targetId: string) {
    if (targetType === ModerationTargetType.ANNOUNCEMENT) {
      await this.annRepo.update(targetId, { isHidden: true });
    } else if (targetType === ModerationTargetType.CLUB_MESSAGE) {
      await this.msgRepo.update(targetId, { isHidden: true });
    } else {
      await this.commentRepo.update(targetId, { isHidden: true });
    }

    const log = this.logRepo.create({
      clubId,
      adminId: await this.resolveAdminId(adminId),
      targetType,
      targetId,
      action: ModerationAction.HIDE,
    });
    return this.logRepo.save(log);
  }

  async deleteContent(adminId: string, clubId: string, targetType: ModerationTargetType, targetId: string) {
    if (targetType === ModerationTargetType.ANNOUNCEMENT) {
      await this.annRepo.delete(targetId);
    } else if (targetType === ModerationTargetType.CLUB_MESSAGE) {
      await this.msgRepo.delete(targetId);
    } else {
      await this.commentRepo.delete(targetId);
    }

    const log = this.logRepo.create({
      clubId,
      adminId: await this.resolveAdminId(adminId),
      targetType,
      targetId,
      action: ModerationAction.DELETE,
    });
    return this.logRepo.save(log);
  }

  async getLogs(clubId: string) {
    return this.logRepo.find({ where: { clubId }, relations: ['admin'], order: { timestamp: 'DESC' } });
  }
}
