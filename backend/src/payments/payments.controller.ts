import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private service: PaymentsService) {}

  @Post()
  @Roles('SUPER_ADMIN')
  create(@Body() dto: any) { return this.service.create(dto); }

  @Get()
  @Roles('SUPER_ADMIN')
  findAll(@Query('studentId') studentId: string, @Query('status') status: string) {
    return this.service.findAll(studentId, status);
  }

  @Get('overview')
  @Roles('SUPER_ADMIN')
  getOverview() { return this.service.getOverview(); }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'STUDENT', 'PARENT')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Patch(':id/pay')
  @Roles('SUPER_ADMIN')
  markPaid(@Param('id') id: string) { return this.service.markPaid(id); }
}
