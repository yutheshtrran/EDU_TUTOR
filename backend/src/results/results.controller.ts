import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ResultsService } from './results.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Results')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('results')
export class ResultsController {
  constructor(private service: ResultsService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'TEACHER')
  publish(@Body() dto: any) { return this.service.publish(dto); }

  @Get('student/:studentId')
  @Roles('SUPER_ADMIN', 'TEACHER', 'STUDENT', 'PARENT')
  getByStudent(@Param('studentId') studentId: string) { return this.service.getByStudent(studentId); }

  @Get('exam/:examId')
  @Roles('SUPER_ADMIN', 'TEACHER')
  getByExam(@Param('examId') examId: string) { return this.service.getByExam(examId); }

  @Get('report')
  @Roles('SUPER_ADMIN')
  getReport(@Query('batchId') batchId: string) { return this.service.getReport(batchId); }
}
