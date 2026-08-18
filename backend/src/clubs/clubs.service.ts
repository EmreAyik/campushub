import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Club } from '../entities/club.entity';
import { Photo, PhotoContext } from '../entities/photo.entity';
import { ClubMembership, MembershipStatus, MembershipRole } from '../entities/club-membership.entity';
import { User } from '../entities/user.entity';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';

@Injectable()
export class ClubsService {
  constructor(
    @InjectRepository(Club) private repo: Repository<Club>,
    @InjectRepository(Photo) private photoRepo: Repository<Photo>,
    @InjectRepository(ClubMembership) private membershipRepo: Repository<ClubMembership>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  private sanitize(club: Club & { memberCount?: number }) {
    const { adminPasswordHash, ...rest } = club;
    return {
      ...rest,
      logoUrl: club.logoPhoto ?? null,
      coverImageUrl: club.coverPhoto ?? null,
      memberCount:
        (club as any).memberCount ??
        (Array.isArray(club.memberships)
          ? club.memberships.filter((m) => m.status === MembershipStatus.ACTIVE).length
          : 0),
    };
  }

  async findAll(category?: string, search?: string) {
    const qb = this.repo
      .createQueryBuilder('club')
      .where('club.isActive = :active', { active: true })
      .orderBy('club.createdAt', 'DESC')
      .loadRelationCountAndMap(
        'club.memberCount',
        'club.memberships',
        'm',
        (q) => q.where('m.status = :s', { s: MembershipStatus.ACTIVE }),
      );

    if (category) qb.andWhere('club.category = :category', { category });
    if (search) qb.andWhere('club.name ILIKE :search', { search: `%${search}%` });

    const clubs = await qb.getMany();
    return clubs.map((c) => this.sanitize(c as any));
  }

  async findById(id: string) {
    const club = await this.repo
      .createQueryBuilder('club')
      .leftJoinAndSelect('club.announcements', 'announcements')
      .leftJoinAndSelect('club.events', 'events')
      .leftJoinAndSelect('club.photos', 'photos')
      .leftJoinAndSelect('club.memberships', 'memberships')
      .loadRelationCountAndMap(
        'club.memberCount',
        'club.memberships',
        'activeMembers',
        (q) => q.where('activeMembers.status = :s', { s: MembershipStatus.ACTIVE }),
      )
      .where('club.id = :id', { id })
      .getOne();
    if (!club) throw new NotFoundException('Club not found');
    return this.sanitize(club as any);
  }

  async create(dto: CreateClubDto) {
    const adminPasswordHash = await bcrypt.hash(dto.adminPassword, 10);
    const { adminPassword, founderUserId, ...rest } = dto;

    if (founderUserId) {
      const founder = await this.userRepo.findOne({ where: { id: founderUserId } });
      if (!founder) throw new NotFoundException('Kurucu olarak secilen kullanici bulunamadi');
    }

    const club = this.repo.create({ ...rest, adminPasswordHash });
    const saved = await this.repo.save(club);

    if (founderUserId) {
      const membership = this.membershipRepo.create({
        userId: founderUserId,
        clubId: saved.id,
        status: MembershipStatus.ACTIVE,
        role: MembershipRole.ADMIN,
      });
      await this.membershipRepo.save(membership);
      await this.userRepo.increment({ id: founderUserId }, 'points', 10);
    }

    return saved;
  }

  async update(id: string, data: UpdateClubDto) {
    await this.repo.update(id, data as any);
    return this.findById(id);
  }

  async remove(id: string) {
    const club = await this.repo.findOne({ where: { id } });
    if (!club) throw new NotFoundException('Club not found');

    const mgr = this.repo.manager;
    await mgr.query(
      `DELETE FROM event_registrations WHERE "eventId" IN (SELECT id FROM events WHERE "clubId" = $1)`,
      [id],
    );
    await mgr.query(`DELETE FROM photos WHERE "clubId" = $1`, [id]);
    await mgr.query(`DELETE FROM comments WHERE "announcementId" IN (SELECT id FROM announcements WHERE "clubId" = $1)`, [id]);
    await mgr.query(`DELETE FROM announcements WHERE "clubId" = $1`, [id]);
    await mgr.query(`DELETE FROM events WHERE "clubId" = $1`, [id]);
    await mgr.query(`DELETE FROM club_memberships WHERE "clubId" = $1`, [id]);
    await mgr.query(`DELETE FROM club_messages WHERE "clubId" = $1`, [id]);
    await mgr.query(`DELETE FROM club_roles WHERE "clubId" = $1`, [id]);
    await mgr.query(`DELETE FROM moderation_logs WHERE "clubId" = $1`, [id]);
    await this.repo.delete(id);
    return { success: true };
  }

  async applyUpload(clubId: string, target: 'logo' | 'cover' | 'gallery', url: string) {
    const club = await this.repo.findOne({ where: { id: clubId } });
    if (!club) throw new NotFoundException('Club not found');

    if (target === 'logo') {
      await this.repo.update(clubId, { logoPhoto: url });
    } else if (target === 'cover') {
      await this.repo.update(clubId, { coverPhoto: url });
    } else if (target === 'gallery') {
      const photo = this.photoRepo.create({
        clubId,
        uploadedBy: clubId,
        url,
        context: PhotoContext.GALLERY,
      });
      await this.photoRepo.save(photo);
    } else {
      throw new BadRequestException('Gecersiz hedef');
    }

    return { url, target };
  }

  async getCategories() {
    const result = await this.repo
      .createQueryBuilder('club')
      .select('DISTINCT club.category', 'category')
      .where('club.isActive = true')
      .getRawMany();
    return result.map((r) => r.category);
  }

  async getStats(id: string) {
    const club = await this.repo.findOne({
      where: { id },
      relations: ['memberships', 'events', 'announcements'],
    });
    if (!club) throw new NotFoundException('Club not found');
    return {
      memberCount: club.memberships.filter((m) => m.status === 'ACTIVE').length,
      eventCount: club.events.length,
      announcementCount: club.announcements.length,
    };
  }
}
