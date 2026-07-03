import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { BatchesService } from './batches.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Batches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('batches')
export class BatchesController {
  constructor(private service: BatchesService) {}

  @Post()
  @Roles('SUPER_ADMIN')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get()
  @Roles('SUPER_ADMIN', 'TEACHER')
  findAll() { return this.service.findAll(); }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Patch(':id')
  @Roles('SUPER_ADMIN')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  remove(@Param('id') id: string) { return this.service.remove(id); }

  @Post(':batchId/students/:studentId')
  @Roles('SUPER_ADMIN')
  addStudent(@Param('batchId') batchId: string, @Param('studentId') studentId: string) {
    return this.service.addStudent(batchId, studentId);
  }

  @Post(':batchId/teachers/:teacherId')
  @Roles('SUPER_ADMIN')
  addTeacher(@Param('batchId') batchId: string, @Param('teacherId') teacherId: string) {
    return this.service.addTeacher(batchId, teacherId);
  }
}
