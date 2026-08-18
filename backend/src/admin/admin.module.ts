import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User } from '../entities/user.entity';
import { Club } from '../entities/club.entity';
import { Event } from '../entities/event.entity';
import { ClubMembership } from '../entities/club-membership.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Club, Event, ClubMembership])],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
