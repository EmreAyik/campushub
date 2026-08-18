import { Controller, Get, Post, Patch, Delete, Param, Query, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ClubMessagesService } from './club-messages.service';

@ApiTags('ClubMessages')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller()
export class ClubMessagesController {
  constructor(private service: ClubMessagesService) {}

  @Get('clubs/:clubId/messages')
  list(
    @Request() req: any,
    @Param('clubId') clubId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
  ) {
    return this.service.list(clubId, req.user.id, limit ? parseInt(limit, 10) : 50, before);
  }

  @Post('clubs/:clubId/messages')
  create(
    @Request() req: any,
    @Param('clubId') clubId: string,
    @Body() body: { body: string },
  ) {
    return this.service.create(clubId, req.user.id, body.body);
  }

  @Delete('club-messages/:id')
  remove(@Request() req: any, @Param('id') id: string) {
    return this.service.remove(id, req.user.id);
  }

  @Patch('club-messages/:id/hide')
  hide(@Request() req: any, @Param('id') id: string) {
    return this.service.setHidden(id, req.user.id, true);
  }

  @Patch('club-messages/:id/unhide')
  unhide(@Request() req: any, @Param('id') id: string) {
    return this.service.setHidden(id, req.user.id, false);
  }

  @Patch('club-messages/:id/pin')
  pin(@Request() req: any, @Param('id') id: string) {
    return this.service.setPinned(id, req.user.id, true);
  }

  @Patch('club-messages/:id/unpin')
  unpin(@Request() req: any, @Param('id') id: string) {
    return this.service.setPinned(id, req.user.id, false);
  }

  @Get('clubs/:clubId/chat-bans')
  listBans(@Request() req: any, @Param('clubId') clubId: string) {
    return this.service.listBans(clubId, req.user.id);
  }

  @Post('clubs/:clubId/chat-bans/:userId')
  ban(@Request() req: any, @Param('clubId') clubId: string, @Param('userId') userId: string) {
    return this.service.banUser(clubId, req.user.id, userId);
  }

  @Delete('clubs/:clubId/chat-bans/:userId')
  unban(@Request() req: any, @Param('clubId') clubId: string, @Param('userId') userId: string) {
    return this.service.unbanUser(clubId, req.user.id, userId);
  }
}
