import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ExamsService } from './exams.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Exams')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('exams')
export class ExamsController {
  constructor(private service: ExamsService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'TEACHER')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get()
  findAll(@Query('courseId') courseId: string, @Query('batchId') batchId: string) {
    return this.service.findAll(courseId, batchId);
  }

  @Get('questions')
  @Roles('SUPER_ADMIN', 'TEACHER')
  getQuestions(@Query('search') search: string, @Query('type') type: string, @Query('difficulty') difficulty: string) {
    return this.service.getQuestions(search, type, difficulty);
  }

  @Post('questions')
  @Roles('SUPER_ADMIN', 'TEACHER')
  createQuestion(@Body() dto: any) { return this.service.createQuestion(dto); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Post(':examId/questions/:questionId')
  @Roles('SUPER_ADMIN', 'TEACHER')
  addQuestion(@Param('examId') examId: string, @Param('questionId') questionId: string, @Body() dto: any) {
    return this.service.addQuestion(examId, questionId, dto.order);
  }

  @Post(':examId/start')
  @Roles('STUDENT')
  startAttempt(@Param('examId') examId: string, @Request() req) {
    return this.service.startAttempt(examId, req.user.studentId);
  }

  @Post('attempts/:attemptId/submit')
  @Roles('STUDENT')
  submitAttempt(@Param('attemptId') attemptId: string, @Body() body: { answers: any }) {
    return this.service.submitAttempt(attemptId, body.answers);
  }
}
