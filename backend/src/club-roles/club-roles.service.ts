import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClubRole } from '../entities/club-role.entity';
import { ClubMembership } from '../entities/club-membership.entity';

@Injectable()
export class ClubRolesService {
  constructor(
    @InjectRepository(ClubRole) private repo: Repository<ClubRole>,
    @InjectRepository(ClubMembership) private memRepo: Repository<ClubMembership>,
  ) {}

  listByClub(clubId: string) {
    return this.repo.find({ where: { clubId }, order: { createdAt: 'ASC' } });
  }

  create(clubId: string, data: { name: string; color?: string; permissions?: string[] }) {
    const role = this.repo.create({
      clubId,
      name: data.name,
      color: data.color || '#4F46E5',
      permissions: data.permissions || [],
    });
    return this.repo.save(role);
  }

  async update(id: string, data: Partial<ClubRole>) {
    const role = await this.repo.findOne({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    Object.assign(role, data);
    return this.repo.save(role);
  }

  async delete(id: string) {
    await this.memRepo.update({ customRoleId: id }, { customRoleId: null });
    await this.repo.delete(id);
    return { success: true };
  }

  async assignToMember(membershipId: string, roleId: string | null) {
    const mem = await this.memRepo.findOne({ where: { id: membershipId } });
    if (!mem) throw new NotFoundException('Membership not found');
    mem.customRoleId = roleId;
    return this.memRepo.save(mem);
  }
}
