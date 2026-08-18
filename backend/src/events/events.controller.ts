import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';
import { OptionalJwtGuard } from '../auth/guards/optional-jwt.guard';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private service: EventsService) {}

  @Get('upcoming')
  getUpcoming() {
    return this.service.getUpcoming();
  }

  @Get('club/:clubId')
  findByClub(@Param('clubId') clubId: string) {
    return this.service.findByClub(clubId);
  }

  @UseGuards(OptionalJwtGuard)
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: any) {
    const event = await this.service.findById(id);
    const userId = req?.user?.id;
    const isRegistered = userId
      ? Array.isArray((event as any).registrations) &&
        (event as any).registrations.some(
          (r: any) => r.userId === userId && r.status !== 'CANCELLED',
        )
      : false;
    return { ...event, isRegistered };
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Post('club/:clubId')
  @ApiOperation({ summary: 'Create a club event' })
  create(@Param('clubId') clubId: string, @Body() body: CreateEventDto) {
    return this.service.create(clubId, { ...body, date: new Date(body.date) });
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateEventDto) {
    const patch: any = { ...body };
    if (body.date) patch.date = new Date(body.date);
    return this.service.update(id, patch);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.delete(id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post(':id/register')
  register(@Request() req: any, @Param('id') id: string) {
    return this.service.register(req.user.id, id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Delete(':id/register')
  cancelRegistration(@Request() req: any, @Param('id') id: string) {
    return this.service.cancelRegistration(req.user.id, id);
  }
}
