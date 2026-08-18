import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Event } from '../entities/event.entity';
import { EventRegistration, RegistrationStatus } from '../entities/event-registration.entity';
import { ClubMembership, MembershipStatus } from '../entities/club-membership.entity';
import { User } from '../entities/user.entity';
import { BadgesService } from '../badges/badges.service';

// Web/mobile UI club.logoUrl & coverImageUrl bekliyor — clubs.service.sanitize ile aynı şema.
function withClubAlias<T extends { club?: any }>(e: T): T {
  const c = (e as any).club;
  if (c) {
    (e as any).club = {
      ...c,
      logoUrl: c.logoUrl ?? c.logoPhoto ?? null,
      coverImageUrl: c.coverImageUrl ?? c.coverPhoto ?? null,
    };
  }
  return e;
}

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event) private eventRepo: Repository<Event>,
    @InjectRepository(EventRegistration) private regRepo: Repository<EventRegistration>,
    @InjectRepository(ClubMembership) private memRepo: Repository<ClubMembership>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private badgesService: BadgesService,
  ) {}

  async findByClub(clubId: string) {
    const events = await this.eventRepo.find({
      where: { clubId },
      order: { date: 'ASC' },
      relations: ['club', 'registrations'],
    });
    return events.map((e) => withClubAlias({
      ...e,
      capacity: e.maxParticipants,
      registrationCount: e.registrations?.filter((r) => r.status === RegistrationStatus.CONFIRMED).length ?? 0,
    }));
  }

  async findById(id: string) {
    const event = await this.eventRepo.findOne({ where: { id }, relations: ['club', 'registrations', 'registrations.user'] });
    if (!event) throw new NotFoundException('Event not found');
    return withClubAlias({
      ...event,
      capacity: event.maxParticipants,
      registrationCount: event.registrations?.filter((r) => r.status === RegistrationStatus.CONFIRMED).length ?? 0,
    });
  }

  async getUpcoming() {
    const events = await this.eventRepo.find({
      where: { date: MoreThanOrEqual(new Date()) },
      order: { date: 'ASC' },
      take: 10,
      relations: ['club', 'registrations'],
    });
    return events.map((e) => withClubAlias({
      ...e,
      capacity: e.maxParticipants,
      registrationCount: e.registrations?.filter((r) => r.status === RegistrationStatus.CONFIRMED).length ?? 0,
    }));
  }

  async create(clubId: string, data: Partial<Event>) {
    const event = this.eventRepo.create({ ...data, clubId });
    return this.eventRepo.save(event);
  }

  async update(id: string, data: Partial<Event>) {
    await this.eventRepo.update(id, data);
    return this.findById(id);
  }

  async register(userId: string, eventId: string) {
    const event = await this.eventRepo.findOne({ where: { id: eventId }, relations: ['registrations'] });
    if (!event) throw new NotFoundException('Event not found');

    // Check membership requirement
    if (event.requiresMembership) {
      const mem = await this.memRepo.findOne({
        where: { userId, clubId: event.clubId, status: MembershipStatus.ACTIVE },
      });
      if (!mem) throw new BadRequestException('Membership required for this event');
    }

    const existing = await this.regRepo.findOne({ where: { userId, eventId } });
    if (existing && existing.status !== RegistrationStatus.CANCELLED) {
      return existing;
    }

    const confirmedCount = event.registrations.filter((r) => r.status === RegistrationStatus.CONFIRMED).length;
    const status = event.maxParticipants && confirmedCount >= event.maxParticipants
      ? RegistrationStatus.WAITLISTED
      : RegistrationStatus.CONFIRMED;

    const reg = existing
      ? Object.assign(existing, { status, registeredAt: new Date() })
      : this.regRepo.create({ userId, eventId, status });
    const saved = await this.regRepo.save(reg);

    if (status === RegistrationStatus.CONFIRMED) {
      await this.userRepo.increment({ id: userId }, 'points', 15);
      // Etkinlik kaydı sonrası otomatik rozet kontrolü
      await this.badgesService.checkAndAward(userId);
    }

    return saved;
  }

  async cancelRegistration(userId: string, eventId: string) {
    const reg = await this.regRepo.findOne({ where: { userId, eventId } });
    if (!reg) throw new NotFoundException('Registration not found');
    reg.status = RegistrationStatus.CANCELLED;
    await this.regRepo.save(reg);

    // Promote from waitlist
    const waitlisted = await this.regRepo.findOne({
      where: { eventId, status: RegistrationStatus.WAITLISTED },
      order: { registeredAt: 'ASC' },
    });
    if (waitlisted) {
      waitlisted.status = RegistrationStatus.CONFIRMED;
      await this.regRepo.save(waitlisted);
      await this.userRepo.increment({ id: waitlisted.userId }, 'points', 15);
      // Bekleme listesinden onaylanan kullanıcı için de rozet kontrolü
      await this.badgesService.checkAndAward(waitlisted.userId);
    }

    return { success: true };
  }

  async delete(id: string) {
    await this.eventRepo.delete(id);
    return { success: true };
  }
}
