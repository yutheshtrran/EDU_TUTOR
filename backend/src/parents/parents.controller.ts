import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ParentsService } from './parents.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Parents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('parents')
export class ParentsController {
  constructor(private service: ParentsService) {}

  @Post()
  @Roles('SUPER_ADMIN')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get()
  @Roles('SUPER_ADMIN')
  findAll(@Query() query: PaginationDto) { return this.service.findAll(query); }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'PARENT')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Patch(':id')
  @Roles('SUPER_ADMIN')
  update(@Param('id') id: string, @Body() dto: any) { return this.service.update(id, dto); }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  remove(@Param('id') id: string) { return this.service.remove(id); }
}
