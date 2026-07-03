import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { SubjectsService } from './subjects.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Subjects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('subjects')
export class SubjectsController {
  constructor(private service: SubjectsService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'TEACHER')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get('course/:courseId')
  findByCourse(@Param('courseId') courseId: string) { return this.service.findByCourse(courseId); }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
