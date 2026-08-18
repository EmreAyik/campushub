import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClubMembership, MembershipStatus, MembershipRole } from '../entities/club-membership.entity';
import { Club, MembershipType } from '../entities/club.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class MembershipsService {
  constructor(
    @InjectRepository(ClubMembership) private repo: Repository<ClubMembership>,
    @InjectRepository(Club) private clubRepo: Repository<Club>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  async join(userId: string, clubId: string) {
    const club = await this.clubRepo.findOne({ where: { id: clubId } });
    if (!club) throw new NotFoundException('Club not found');

    const existing = await this.repo.findOne({ where: { userId, clubId } });
    if (existing && existing.status === MembershipStatus.ACTIVE) {
      throw new BadRequestException('Already a member');
    }
    if (existing && existing.status === MembershipStatus.PENDING) {
      throw new BadRequestException('Application already pending');
    }

    const status = club.membershipType === MembershipType.OPEN
      ? MembershipStatus.ACTIVE
      : MembershipStatus.PENDING;

    const membership = existing
      ? Object.assign(existing, { status, role: MembershipRole.MEMBER })
      : this.repo.create({ userId, clubId, status, role: MembershipRole.MEMBER });
    const saved = await this.repo.save(membership);

    // Award points for joining (only fresh joins, not re-activations after leave)
    if (status === MembershipStatus.ACTIVE && !existing) {
      await this.userRepo.increment({ id: userId }, 'points', 10);
    }

    return saved;
  }

  async getPending(clubId: string) {
    return this.repo.find({
      where: { clubId, status: MembershipStatus.PENDING },
      relations: ['user'],
    });
  }

  async getMembers(clubId: string) {
    const members = await this.repo.find({
      where: { clubId, status: MembershipStatus.ACTIVE },
      relations: ['user'],
    });
    const roleIds = Array.from(new Set(members.map((m) => m.customRoleId).filter(Boolean))) as string[];
    const roles = roleIds.length
      ? await this.repo.manager.query(
          `SELECT id, name, color FROM club_roles WHERE id = ANY($1::uuid[])`,
          [roleIds],
        )
      : [];
    const roleMap = new Map<string, any>(roles.map((r: any) => [r.id, r]));
    return members.map((m) => ({
      ...m,
      customRole: m.customRoleId ? roleMap.get(m.customRoleId) : null,
    }));
  }

  async approve(membershipId: string) {
    const mem = await this.repo.findOne({ where: { id: membershipId } });
    if (!mem) throw new NotFoundException('Membership not found');
    mem.status = MembershipStatus.ACTIVE;
    await this.repo.save(mem);
    await this.userRepo.increment({ id: mem.userId }, 'points', 10);
    return mem;
  }

  async reject(membershipId: string) {
    const mem = await this.repo.findOne({ where: { id: membershipId } });
    if (!mem) throw new NotFoundException('Membership not found');
    mem.status = MembershipStatus.REJECTED;
    return this.repo.save(mem);
  }

  async leave(userId: string, clubId: string) {
    const mem = await this.repo.findOne({ where: { userId, clubId } });
    if (!mem) throw new NotFoundException('Membership not found');
    return this.repo.remove(mem);
  }

  async removeById(membershipId: string) {
    const mem = await this.repo.findOne({ where: { id: membershipId } });
    if (!mem) throw new NotFoundException('Membership not found');
    return this.repo.remove(mem);
  }

  async getUserMemberships(userId: string) {
    return this.repo.find({
      where: [
        { userId, status: MembershipStatus.ACTIVE },
        { userId, status: MembershipStatus.PENDING },
      ],
      relations: ['club'],
    });
  }
}
