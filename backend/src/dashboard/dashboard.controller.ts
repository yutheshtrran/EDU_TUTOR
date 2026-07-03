import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private service: DashboardService) {}

  @Get('admin')
  getAdminStats() { return this.service.getAdminStats(); }

  @Get('teacher')
  getTeacherStats(@Request() req) { return this.service.getTeacherStats(req.user.teacherId); }

  @Get('student')
  getStudentStats(@Request() req) { return this.service.getStudentStats(req.user.studentId); }

  @Get('parent')
  getParentStats(@Request() req) { return this.service.getParentStats(req.user.parentId); }
}
