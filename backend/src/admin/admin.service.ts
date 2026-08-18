import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../entities/user.entity';
import { Club } from '../entities/club.entity';
import { Event } from '../entities/event.entity';
import { ClubMembership } from '../entities/club-membership.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Club) private clubs: Repository<Club>,
    @InjectRepository(Event) private events: Repository<Event>,
    @InjectRepository(ClubMembership) private memberships: Repository<ClubMembership>,
  ) {}

  async listUsers() {
    return this.users.find({
      select: ['id', 'email', 'fullName', 'role', 'points', 'createdAt'],
      order: { createdAt: 'DESC' },
    });
  }

  async updateUserRole(userId: string, role: UserRole) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    user.role = role;
    await this.users.save(user);
    return { id: user.id, role: user.role };
  }

  async deleteUser(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const mgr = this.users.manager;
    await mgr.query(`DELETE FROM user_badges WHERE "userId" = $1`, [userId]);
    await mgr.query(`DELETE FROM comments WHERE "userId" = $1`, [userId]);
    await mgr.query(`DELETE FROM event_registrations WHERE "userId" = $1`, [userId]);
    await mgr.query(`DELETE FROM club_messages WHERE "userId" = $1`, [userId]);
    await mgr.query(`DELETE FROM ai_recommendations WHERE "userId" = $1`, [userId]);
    await mgr.query(`DELETE FROM moderation_logs WHERE "adminId" = $1`, [userId]);
    await this.memberships.delete({ userId });
    await this.users.delete(userId);
    return { success: true };
  }

  async platformStats() {
    const [totalUsers, totalClubs, totalEvents, totalMemberships] = await Promise.all([
      this.users.count(),
      this.clubs.count(),
      this.events.count(),
      this.memberships.count(),
    ]);
    const roleCounts = await this.users
      .createQueryBuilder('u')
      .select('u.role', 'role')
      .addSelect('COUNT(*)', 'count')
      .groupBy('u.role')
      .getRawMany();
    return {
      totalUsers,
      totalClubs,
      totalEvents,
      totalMemberships,
      usersByRole: roleCounts,
    };
  }
}
