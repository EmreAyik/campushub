import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AIRecommendation } from '../entities/ai-recommendation.entity';
import { ClubMembership } from '../entities/club-membership.entity';
import { Club } from '../entities/club.entity';
import { User } from '../entities/user.entity';
import { Event } from '../entities/event.entity';
import { AIRecommendationService } from './ai-recommendation.service';
import { AIRecommendationController } from './ai-recommendation.controller';

@Module({
  imports: [TypeOrmModule.forFeature([AIRecommendation, ClubMembership, Club, User, Event])],
  controllers: [AIRecommendationController],
  providers: [AIRecommendationService],
  exports: [AIRecommendationService],
})
export class AIRecommendationModule {}
