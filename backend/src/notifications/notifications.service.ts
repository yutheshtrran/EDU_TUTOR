import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async send(userId: string, title: string, message: string, channel: any = 'IN_APP', metadata?: any) {
    return this.prisma.notification.create({
      data: { userId, title, message, channel, metadata },
    });
  }

  async sendToMany(userIds: string[], title: string, message: string, channel: any = 'IN_APP') {
    return this.prisma.notification.createMany({
      data: userIds.map((userId) => ({ userId, title, message, channel })),
    });
  }

  async getForUser(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { status: 'READ', readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, status: 'UNREAD' },
      data: { status: 'READ', readAt: new Date() },
    });
  }

  async getUnreadCount(userId: string) {
    return this.prisma.notification.count({ where: { userId, status: 'UNREAD' } });
  }
}
