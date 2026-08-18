import { Controller, Post, Get, Patch, Delete, Param, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { MembershipsService } from './memberships.service';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Memberships')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('memberships')
export class MembershipsController {
  constructor(private service: MembershipsService) {}

  @Post('join/:clubId')
  join(@Request() req: any, @Param('clubId') clubId: string) {
    return this.service.join(req.user.id, clubId);
  }

  @Delete('leave/:clubId')
  leave(@Request() req: any, @Param('clubId') clubId: string) {
    return this.service.leave(req.user.id, clubId);
  }

  @Get('my')
  myMemberships(@Request() req: any) {
    return this.service.getUserMemberships(req.user.id);
  }

  @Get('club/:clubId/members')
  getMembers(@Param('clubId') clubId: string) {
    return this.service.getMembers(clubId);
  }

  @UseGuards(RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Get('club/:clubId/pending')
  getPending(@Param('clubId') clubId: string) {
    return this.service.getPending(clubId);
  }

  @UseGuards(RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch(':id/approve')
  approve(@Param('id') id: string) {
    return this.service.approve(id);
  }

  @UseGuards(RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch(':id/reject')
  reject(@Param('id') id: string) {
    return this.service.reject(id);
  }

  @UseGuards(RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Delete(':id')
  removeMember(@Param('id') id: string) {
    return this.service.removeById(id);
  }
}
