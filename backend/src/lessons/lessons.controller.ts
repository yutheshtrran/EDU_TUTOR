import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { LessonsService } from './lessons.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Lessons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('lessons')
export class LessonsController {
  constructor(private service: LessonsService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'TEACHER')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get('module/:moduleId')
  findByModule(@Param('moduleId') moduleId: string) { return this.service.findByModule(moduleId); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  remove(@Param('id') id: string) { return this.service.remove(id); }

  @Post(':lessonId/progress')
  @Roles('STUDENT')
  trackProgress(@Param('lessonId') lessonId: string, @Body() dto: any, @Request() req) {
    return this.service.trackProgress(req.user.studentId, lessonId, dto);
  }
}
