import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ModulesService } from './modules.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Modules')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('course-modules')
export class ModulesController {
  constructor(private service: ModulesService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'TEACHER')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get('subject/:subjectId')
  findBySubject(@Param('subjectId') subjectId: string) { return this.service.findBySubject(subjectId); }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
