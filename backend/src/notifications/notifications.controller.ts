import { Controller, Get, Post, Patch, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private service: NotificationsService) {}

  @Get()
  getForUser(@Request() req) { return this.service.getForUser(req.user.sub); }

  @Get('unread-count')
  getUnreadCount(@Request() req) { return this.service.getUnreadCount(req.user.sub); }

  @Patch(':id/read')
  markRead(@Param('id') id: string) { return this.service.markRead(id); }

  @Patch('read-all')
  markAllRead(@Request() req) { return this.service.markAllRead(req.user.sub); }

  @Post('send')
  send(@Body() dto: { userId: string; title: string; message: string; channel?: any }) {
    return this.service.send(dto.userId, dto.title, dto.message, dto.channel);
  }
}
