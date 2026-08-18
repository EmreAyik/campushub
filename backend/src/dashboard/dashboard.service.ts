import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Club } from '../entities/club.entity';
import { User } from '../entities/user.entity';
import { ClubMembership, MembershipStatus } from '../entities/club-membership.entity';
import { Event } from '../entities/event.entity';
import { EventRegistration } from '../entities/event-registration.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Club) private clubRepo: Repository<Club>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(ClubMembership) private memRepo: Repository<ClubMembership>,
    @InjectRepository(Event) private eventRepo: Repository<Event>,
    @InjectRepository(EventRegistration) private regRepo: Repository<EventRegistration>,
  ) {}

  async getOverview() {
    const [totalClubs, totalStudents, totalEvents, totalMemberships] = await Promise.all([
      this.clubRepo.count({ where: { isActive: true } }),
      this.userRepo.count({ where: { role: 'STUDENT' as any } }),
      this.eventRepo.count(),
      this.memRepo.count({ where: { status: MembershipStatus.ACTIVE } }),
    ]);

    return { totalClubs, totalStudents, totalEvents, totalMemberships };
  }

  async getClubStats() {
    const clubs = await this.clubRepo.find({
      where: { isActive: true },
      relations: ['memberships', 'events'],
    });

    return clubs.map((club) => ({
      id: club.id,
      name: club.name,
      category: club.category,
      memberCount: club.memberships.filter((m) => m.status === MembershipStatus.ACTIVE).length,
      eventCount: club.events.length,
    }));
  }

  async getCategoryStats() {
    const result = await this.clubRepo
      .createQueryBuilder('club')
      .select('club.category', 'category')
      .addSelect('COUNT(*)', 'clubCount')
      .where('club.isActive = true')
      .groupBy('club.category')
      .getRawMany();
    return result;
  }
}
