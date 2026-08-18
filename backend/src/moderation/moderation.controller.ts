import { Controller, Post, Get, Param, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ModerationService } from './moderation.service';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';
import { ModerationActionDto } from './dto/moderation-action.dto';

@ApiTags('Moderation')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('CLUB_ADMIN', 'SUPER_ADMIN')
@Controller('moderation')
export class ModerationController {
  constructor(private service: ModerationService) {}

  @Post('hide')
  hide(@Request() req: any, @Body() body: ModerationActionDto) {
    return this.service.hideContent(req.user.id || req.user.sub, body.clubId, body.targetType, body.targetId);
  }

  @Post('delete')
  delete(@Request() req: any, @Body() body: ModerationActionDto) {
    return this.service.deleteContent(req.user.id || req.user.sub, body.clubId, body.targetType, body.targetId);
  }

  @Get('logs/:clubId')
  getLogs(@Param('clubId') clubId: string) {
    return this.service.getLogs(clubId);
  }
}
