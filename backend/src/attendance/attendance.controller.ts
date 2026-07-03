import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private service: AttendanceService) {}

  @Post('batch/:batchId')
  @Roles('SUPER_ADMIN', 'TEACHER')
  markBatch(
    @Param('batchId') batchId: string,
    @Body() body: { date: string; records: any[] },
    @Request() req,
  ) {
    return this.service.markBatch(batchId, req.user.teacherId, body.date, body.records);
  }

  @Get('student/:studentId')
  @Roles('SUPER_ADMIN', 'TEACHER', 'STUDENT', 'PARENT')
  getByStudent(
    @Param('studentId') studentId: string,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    return this.service.getByStudent(studentId, from, to);
  }

  @Get('batch/:batchId')
  @Roles('SUPER_ADMIN', 'TEACHER')
  getByBatch(@Param('batchId') batchId: string, @Query('date') date: string) {
    return this.service.getByBatch(batchId, date);
  }

  @Get('report')
  @Roles('SUPER_ADMIN', 'TEACHER')
  getReport(@Query('batchId') batchId: string, @Query('from') from: string, @Query('to') to: string) {
    return this.service.getReport(batchId, from, to);
  }
}
