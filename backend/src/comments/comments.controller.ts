import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';
import { CreateCommentDto } from './dto/create-comment.dto';

@ApiTags('Comments')
@Controller('comments')
export class CommentsController {
  constructor(private service: CommentsService) {}

  @Get('announcement/:announcementId')
  findByAnnouncement(@Param('announcementId') announcementId: string) {
    return this.service.findByAnnouncement(announcementId);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post('announcement/:announcementId')
  create(
    @Request() req: any,
    @Param('announcementId') announcementId: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.service.create(req.user.id, announcementId, dto.body);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('CLUB_ADMIN', 'SUPER_ADMIN')
  @Patch(':id/hide')
  hide(@Param('id') id: string) {
    return this.service.hide(id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  delete(@Request() req: any, @Param('id') id: string) {
    return this.service.deleteOwn(id, req.user.id, req.user.role);
  }
}
