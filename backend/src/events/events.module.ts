import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Event } from '../entities/event.entity';
import { EventRegistration } from '../entities/event-registration.entity';
import { ClubMembership } from '../entities/club-membership.entity';
import { User } from '../entities/user.entity';
import { EventsService } from './events.service';
import { EventsController } from './events.controller';
import { BadgesModule } from '../badges/badges.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Event, EventRegistration, ClubMembership, User]),
    BadgesModule,
  ],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
