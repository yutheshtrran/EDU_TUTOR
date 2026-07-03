import { Controller, Get, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private service: UsersService) {}

  @Get()
  @Roles('SUPER_ADMIN')
  findAll() { return this.service.findAll(); }

  @Patch(':id/toggle-active')
  @Roles('SUPER_ADMIN')
  toggleActive(@Param('id') id: string) { return this.service.toggleActive(id); }

  @Patch(':id/profile')
  updateProfile(@Param('id') id: string, @Body() dto: any) { return this.service.updateProfile(id, dto); }
}
