import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AssignmentsService } from './assignments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Assignments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('assignments')
export class AssignmentsController {
  constructor(private service: AssignmentsService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'TEACHER')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get()
  findAll(@Query('courseId') courseId: string, @Query('batchId') batchId: string) {
    return this.service.findAll(courseId, batchId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Post(':id/submit')
  @Roles('STUDENT')
  submit(@Param('id') assignmentId: string, @Body() dto: any, @Request() req) {
    return this.service.submit(assignmentId, req.user.studentId, dto);
  }

  @Patch('submissions/:submissionId/grade')
  @Roles('SUPER_ADMIN', 'TEACHER')
  grade(@Param('submissionId') submissionId: string, @Body() dto: any) {
    return this.service.grade(submissionId, dto);
  }
}
