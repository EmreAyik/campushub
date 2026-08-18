import { Injectable, ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ClubMessage } from '../entities/club-message.entity';
import { ClubMembership, MembershipStatus, MembershipRole } from '../entities/club-membership.entity';
import { ClubRole } from '../entities/club-role.entity';
import { User, UserRole } from '../entities/user.entity';
import { ModerationLog, ModerationTargetType, ModerationAction } from '../entities/moderation-log.entity';

@Injectable()
export class ClubMessagesService {
  constructor(
    @InjectRepository(ClubMessage) private repo: Repository<ClubMessage>,
    @InjectRepository(ClubMembership) private memRepo: Repository<ClubMembership>,
    @InjectRepository(ClubRole) private roleRepo: Repository<ClubRole>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(ModerationLog) private logRepo: Repository<ModerationLog>,
  ) {}

  private async assertMember(userId: string, clubId: string) {
    const mem = await this.memRepo.findOne({
      where: { userId, clubId, status: MembershipStatus.ACTIVE },
    });
    if (!mem) throw new ForbiddenException('Sadece aktif uyeler sohbete erisebilir');
    return mem;
  }

  private async isAdmin(requesterId: string, clubId: string): Promise<boolean> {
    if (requesterId === clubId) return true;
    const user = await this.userRepo.findOne({ where: { id: requesterId } });
    if (user?.role === UserRole.SUPER_ADMIN) return true;
    const mem = await this.memRepo.findOne({
      where: { userId: requesterId, clubId, status: MembershipStatus.ACTIVE, role: MembershipRole.ADMIN },
    });
    return !!mem;
  }

  private async assertAdmin(requesterId: string, clubId: string) {
    if (!(await this.isAdmin(requesterId, clubId))) {
      throw new ForbiddenException('Yonetici yetkisi gerekli');
    }
  }

  private async getMessageOrThrow(id: string) {
    const msg = await this.repo.findOne({ where: { id } });
    if (!msg) throw new NotFoundException('Mesaj bulunamadi');
    return msg;
  }

  private async resolveAdminId(requesterId: string): Promise<string | null> {
    const realUser = await this.userRepo.findOne({ where: { id: requesterId } });
    return realUser ? requesterId : null;
  }

  private async serialize(msg: ClubMessage, memMap: Map<string, ClubMembership>, roleMap: Map<string, ClubRole>, userMap: Map<string, User>) {
    const isAdminMessage = !msg.userId;
    const mem = msg.userId ? memMap.get(msg.userId) : undefined;
    const roleObj = mem?.customRoleId ? roleMap.get(mem.customRoleId) : undefined;
    const u = msg.userId ? userMap.get(msg.userId) : undefined;
    return {
      id: msg.id,
      body: msg.isHidden ? '[silindi]' : msg.body,
      isHidden: msg.isHidden,
      isPinned: msg.isPinned,
      createdAt: msg.createdAt,
      user: u
        ? { id: u.id, fullName: u.fullName, profilePhoto: u.profilePhoto ?? null }
        : { id: msg.clubId, fullName: 'Kulup Admin', profilePhoto: null },
      role: roleObj ? { id: roleObj.id, name: roleObj.name, color: roleObj.color } : null,
      isAdminMessage,
    };
  }

  async list(clubId: string, requesterId: string, limit = 50, before?: string) {
    const isAdmin = await this.isAdmin(requesterId, clubId);
    if (!isAdmin) {
      // banned users still see chat read-only; only membership required
      await this.assertMember(requesterId, clubId);
    }

    const where: any = { clubId };
    if (before) {
      const cursor = await this.repo.findOne({ where: { id: before } });
      if (cursor) where.createdAt = LessThan(cursor.createdAt);
    }

    const recent = await this.repo.find({
      where,
      order: { createdAt: 'DESC' },
      take: Math.min(limit, 100),
      relations: ['user'],
    });

    const pinnedRaw = await this.repo.findOne({
      where: { clubId, isPinned: true },
      relations: ['user'],
    });

    const memberships = await this.memRepo.find({ where: { clubId } });
    const roleIds = memberships.map((m) => m.customRoleId).filter(Boolean) as string[];
    const roles = roleIds.length
      ? await this.roleRepo.find({ where: roleIds.map((id) => ({ id })) })
      : [];
    const roleMap = new Map(roles.map((r) => [r.id, r]));
    const memMap = new Map(memberships.map((m) => [m.userId, m]));

    const allMsgs = pinnedRaw && !recent.find((m) => m.id === pinnedRaw.id) ? [...recent, pinnedRaw] : recent;
    const userIds = Array.from(
      new Set(allMsgs.map((m) => m.userId).filter((id): id is string => !!id)),
    );
    const users = userIds.length
      ? await this.userRepo.find({ where: userIds.map((id) => ({ id })) })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const messages = await Promise.all(recent.reverse().map((m) => this.serialize(m, memMap, roleMap, userMap)));
    const pinned = pinnedRaw ? await this.serialize(pinnedRaw, memMap, roleMap, userMap) : null;

    const myMem = memberships.find((m) => m.userId === requesterId);
    const isBanned = !!myMem?.chatBannedAt;

    return { pinned, messages, isBanned, isAdmin };
  }

  async create(clubId: string, userId: string, body: string) {
    if (!body?.trim()) throw new BadRequestException('Mesaj bos olamaz');

    const isAdminCaller = await this.isAdmin(userId, clubId);
    let senderUserId: string | null = userId;
    if (!isAdminCaller) {
      const mem = await this.assertMember(userId, clubId);
      if (mem.chatBannedAt) {
        throw new ForbiddenException('Sohbete yazma yetkin susturulmus');
      }
    } else {
      // Club admin login: token sub === clubId, which is not a real User row.
      // Verify the sender is a real user; otherwise store as anonymous club admin (userId=null).
      const realUser = await this.userRepo.findOne({ where: { id: userId } });
      if (!realUser) senderUserId = null;
    }

    const msg = this.repo.create({ clubId, userId: senderUserId, body: body.trim() });
    await this.repo.save(msg);
    return { success: true, id: msg.id };
  }

  async remove(messageId: string, requesterId: string) {
    const msg = await this.getMessageOrThrow(messageId);
    const isAdminCaller = await this.isAdmin(requesterId, msg.clubId);
    const isOwner = msg.userId === requesterId;
    if (!isAdminCaller && !isOwner) {
      throw new ForbiddenException('Silme yetkiniz yok');
    }

    await this.repo.delete(messageId);

    if (isAdminCaller) {
      const log = this.logRepo.create({
        clubId: msg.clubId,
        adminId: await this.resolveAdminId(requesterId),
        targetType: ModerationTargetType.CLUB_MESSAGE,
        targetId: messageId,
        action: ModerationAction.DELETE,
      });
      await this.logRepo.save(log);
    }
    return { success: true };
  }

  async setHidden(messageId: string, requesterId: string, hidden: boolean) {
    const msg = await this.getMessageOrThrow(messageId);
    await this.assertAdmin(requesterId, msg.clubId);

    msg.isHidden = hidden;
    await this.repo.save(msg);

    if (hidden) {
      const log = this.logRepo.create({
        clubId: msg.clubId,
        adminId: await this.resolveAdminId(requesterId),
        targetType: ModerationTargetType.CLUB_MESSAGE,
        targetId: messageId,
        action: ModerationAction.HIDE,
      });
      await this.logRepo.save(log);
    }
    return { success: true, isHidden: msg.isHidden };
  }

  async setPinned(messageId: string, requesterId: string, pinned: boolean) {
    const msg = await this.getMessageOrThrow(messageId);
    await this.assertAdmin(requesterId, msg.clubId);

    if (pinned) {
      await this.repo.update({ clubId: msg.clubId, isPinned: true }, { isPinned: false });
    }
    msg.isPinned = pinned;
    await this.repo.save(msg);
    return { success: true, isPinned: msg.isPinned };
  }

  async banUser(clubId: string, requesterId: string, targetUserId: string) {
    await this.assertAdmin(requesterId, clubId);
    const mem = await this.memRepo.findOne({
      where: { clubId, userId: targetUserId, status: MembershipStatus.ACTIVE },
    });
    if (!mem) throw new NotFoundException('Aktif uye bulunamadi');
    mem.chatBannedAt = new Date();
    await this.memRepo.save(mem);
    return { success: true };
  }

  async unbanUser(clubId: string, requesterId: string, targetUserId: string) {
    await this.assertAdmin(requesterId, clubId);
    const mem = await this.memRepo.findOne({
      where: { clubId, userId: targetUserId },
    });
    if (!mem) throw new NotFoundException('Uye bulunamadi');
    mem.chatBannedAt = null;
    await this.memRepo.save(mem);
    return { success: true };
  }

  async listBans(clubId: string, requesterId: string) {
    await this.assertAdmin(requesterId, clubId);
    const banned = await this.memRepo.find({
      where: { clubId, chatBannedAt: undefined as any },
      relations: ['user'],
    });
    // typeorm doesn't filter by Not Null easily; do it in JS
    return (await this.memRepo.find({ where: { clubId }, relations: ['user'] }))
      .filter((m) => m.chatBannedAt !== null)
      .map((m) => ({
        membershipId: m.id,
        userId: m.userId,
        fullName: m.user?.fullName,
        chatBannedAt: m.chatBannedAt,
      }));
  }
}
