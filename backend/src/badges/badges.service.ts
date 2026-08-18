import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Badge } from '../entities/badge.entity';
import { UserBadge } from '../entities/user-badge.entity';
import { User } from '../entities/user.entity';
import { EventRegistration, RegistrationStatus } from '../entities/event-registration.entity';

@Injectable()
export class BadgesService {
  constructor(
    @InjectRepository(Badge) private badgeRepo: Repository<Badge>,
    @InjectRepository(UserBadge) private ubRepo: Repository<UserBadge>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(EventRegistration) private regRepo: Repository<EventRegistration>,
  ) {}

  async findAll() {
    return this.badgeRepo.find({ order: { requiredEventCount: 'ASC', requiredPoints: 'ASC' } });
  }

  async getUserBadges(userId: string) {
    return this.ubRepo.find({ where: { userId }, relations: ['badge'] });
  }

  async checkAndAward(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) return;

    // Kullanıcının onaylı etkinlik katılım sayısını say
    const eventCount = await this.regRepo.count({
      where: { userId, status: RegistrationStatus.CONFIRMED },
    });

    const allBadges = await this.badgeRepo.find();
    const existing = await this.ubRepo.find({ where: { userId } });
    const existingIds = new Set(existing.map((e) => e.badgeId));

    const newBadges: UserBadge[] = [];
    for (const badge of allBadges) {
      if (!existingIds.has(badge.id)) {
        const pointsOk = user.points >= badge.requiredPoints;
        const eventOk = eventCount >= badge.requiredEventCount;
        if (pointsOk && eventOk) {
          newBadges.push(this.ubRepo.create({ userId, badgeId: badge.id }));
        }
      }
    }

    if (newBadges.length) await this.ubRepo.save(newBadges);
    return newBadges;
  }
}
