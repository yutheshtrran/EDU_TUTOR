import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  async markBatch(batchId: string, teacherId: string, date: string, records: Array<{ studentId: string; status: any; remarks?: string }>) {
    const ops = records.map((r) =>
      this.prisma.attendance.upsert({
        where: { studentId_date_batchId: { studentId: r.studentId, date: new Date(date), batchId } },
        create: { studentId: r.studentId, teacherId, batchId, date: new Date(date), status: r.status, remarks: r.remarks },
        update: { status: r.status, remarks: r.remarks },
      }),
    );
    return Promise.all(ops);
  }

  async getByStudent(studentId: string, from?: string, to?: string) {
    const where: any = { studentId };
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    }
    const records = await this.prisma.attendance.findMany({
      where,
      orderBy: { date: 'desc' },
    });
    const total = records.length;
    const present = records.filter((r) => r.status === 'PRESENT').length;
    return { records, total, present, percentage: total ? Math.round((present / total) * 100) : 0 };
  }

  async getByBatch(batchId: string, date?: string) {
    const where: any = { batchId };
    if (date) where.date = new Date(date);
    return this.prisma.attendance.findMany({
      where,
      include: { student: true },
      orderBy: { date: 'desc' },
    });
  }

  async getReport(batchId?: string, from?: string, to?: string) {
    const where: any = {};
    if (batchId) where.batchId = batchId;
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    }
    return this.prisma.attendance.groupBy({
      by: ['studentId', 'status'],
      where,
      _count: { status: true },
    });
  }
}
