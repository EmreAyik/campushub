import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementCategory } from '../entities/announcement.entity';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';
import { MembershipsService } from '../memberships/memberships.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';

@ApiTags('Announcements')
@Controller('announcements')
export class AnnouncementsController {
  constructor(
    private service: AnnouncementsService,
    private membershipsService: MembershipsService,
  ) {}

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Get('feed')
  async getFeed(@Request() req: any) {
    const memberships = await this.membershipsService.getUserMemberships(req.user.id);
    const clubIds = memberships.map((m) => m.clubId);
    return this.service.getFeed(clubIds);
  }

  @Get('club/:clubId')
  findByClub(@Param('clubId') clubId: string, @Query('category') category?: AnnouncementCategory) {
    return this.service.findByClub(clubId, category);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Post('club/:clubId')
  @ApiOperation({ summary: 'Create an announcement for a club' })
  create(@Param('clubId') clubId: string, @Body() body: CreateAnnouncementDto) {
    return this.service.create(clubId, body);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateAnnouncementDto) {
    return this.service.update(id, body);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch(':id/hide')
  hide(@Param('id') id: string) {
    return this.service.hide(id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.delete(id);
  }
}
