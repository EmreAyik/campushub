import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClubRole } from '../entities/club-role.entity';
import { ClubMembership } from '../entities/club-membership.entity';
import { ClubRolesService } from './club-roles.service';
import { ClubRolesController } from './club-roles.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ClubRole, ClubMembership])],
  controllers: [ClubRolesController],
  providers: [ClubRolesService],
  exports: [ClubRolesService],
})
export class ClubRolesModule {}
