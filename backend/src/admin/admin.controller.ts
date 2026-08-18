import { Body, Controller, Delete, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';
import { UpdateRoleDto } from './dto/update-role.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('SUPER_ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('users')
  @ApiOperation({ summary: 'List all users (super admin only)' })
  listUsers() {
    return this.service.listUsers();
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Promote / demote a user' })
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.service.updateUserRole(id, dto.role);
  }

  @Delete('users/:id')
  @ApiOperation({ summary: 'Delete a user' })
  deleteUser(@Param('id') id: string) {
    return this.service.deleteUser(id);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Platform-wide statistics' })
  stats() {
    return this.service.platformStats();
  }
}
