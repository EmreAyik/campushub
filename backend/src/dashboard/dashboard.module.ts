import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Club } from '../entities/club.entity';
import { User } from '../entities/user.entity';
import { ClubMembership } from '../entities/club-membership.entity';
import { Event } from '../entities/event.entity';
import { EventRegistration } from '../entities/event-registration.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Club, User, ClubMembership, Event, EventRegistration])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
