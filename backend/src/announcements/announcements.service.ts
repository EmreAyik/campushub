import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement, AnnouncementCategory } from '../entities/announcement.entity';

// Web/mobile UI'da club.logoUrl & coverImageUrl bekliyor (clubs.service.sanitize ile aynı şema).
// Announcement'lara nested gelen club objesini de aynı şekilde alias'la — yoksa logo gözükmez.
function withClubAlias<T extends { club?: any } | undefined>(ann: T): T {
  if (!ann) return ann;
  const c = (ann as any).club;
  if (c) {
    (ann as any).club = {
      ...c,
      logoUrl: c.logoUrl ?? c.logoPhoto ?? null,
      coverImageUrl: c.coverImageUrl ?? c.coverPhoto ?? null,
    };
  }
  return ann;
}

@Injectable()
export class AnnouncementsService {
  constructor(@InjectRepository(Announcement) private repo: Repository<Announcement>) {}

  async findByClub(clubId: string, category?: AnnouncementCategory) {
    const where: any = { clubId, isHidden: false };
    if (category) where.category = category;
    const list = await this.repo.find({
      where,
      order: { publishedAt: 'DESC' },
      relations: ['club', 'comments', 'comments.user'],
    });
    return list.map((a) => withClubAlias(a));
  }

  async findById(id: string) {
    const ann = await this.repo.findOne({ where: { id }, relations: ['club', 'comments', 'comments.user'] });
    if (!ann) throw new NotFoundException('Announcement not found');
    return withClubAlias(ann);
  }

  async getFeed(clubIds: string[]) {
    if (!clubIds.length) return [];
    const list = await this.repo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.club', 'club')
      .where('a.clubId IN (:...clubIds)', { clubIds })
      .andWhere('a.isHidden = false')
      .orderBy('a.publishedAt', 'DESC')
      .take(20)
      .getMany();
    return list.map((a) => withClubAlias(a));
  }

  async create(clubId: string, data: Partial<Announcement>) {
    const ann = this.repo.create({ ...data, clubId });
    return this.repo.save(ann);
  }

  async update(id: string, data: Partial<Announcement>) {
    await this.repo.update(id, data);
    return this.findById(id);
  }

  async hide(id: string) {
    await this.repo.update(id, { isHidden: true });
    return { success: true };
  }

  async delete(id: string) {
    await this.repo.delete(id);
    return { success: true };
  }
}
