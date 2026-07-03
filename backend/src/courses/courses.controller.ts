import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('courses')
export class CoursesController {
  constructor(private service: CoursesService) {}

  @Get('categories')
  getCategories() { return this.service.getCategories(); }

  @Post('categories')
  @Roles('SUPER_ADMIN')
  createCategory(@Body() dto: any) { return this.service.createCategory(dto); }

  @Post()
  @Roles('SUPER_ADMIN', 'TEACHER')
  create(@Body() dto: any, @Request() req) {
    return this.service.create(dto, req.user.teacherId || dto.teacherId);
  }

  @Get()
  findAll(@Query() query: PaginationDto) { return this.service.findAll(query); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'TEACHER')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  remove(@Param('id') id: string) { return this.service.remove(id); }

  @Post(':id/publish')
  @Roles('SUPER_ADMIN', 'TEACHER')
  publish(@Param('id') id: string) { return this.service.publish(id); }

  @Post(':courseId/enroll/:studentId')
  @Roles('SUPER_ADMIN')
  enroll(@Param('courseId') courseId: string, @Param('studentId') studentId: string) {
    return this.service.enroll(courseId, studentId);
  }
}
