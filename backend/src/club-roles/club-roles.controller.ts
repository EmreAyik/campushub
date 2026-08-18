import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ClubRolesService } from './club-roles.service';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('ClubRoles')
@ApiBearerAuth()
@Controller()
export class ClubRolesController {
  constructor(private service: ClubRolesService) {}

  @Get('clubs/:clubId/roles')
  list(@Param('clubId') clubId: string) {
    return this.service.listByClub(clubId);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Post('clubs/:clubId/roles')
  create(@Param('clubId') clubId: string, @Body() body: { name: string; color?: string; permissions?: string[] }) {
    return this.service.create(clubId, body);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch('club-roles/:id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.service.update(id, body);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Delete('club-roles/:id')
  remove(@Param('id') id: string) {
    return this.service.delete(id);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch('memberships/:id/custom-role')
  assign(@Param('id') id: string, @Body() body: { roleId: string | null }) {
    return this.service.assignToMember(id, body.roleId);
  }
}
