import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: any) {
    const count = await this.prisma.payment.count();
    const invoiceNo = `INV${String(count + 1).padStart(6, '0')}`;
    return this.prisma.payment.create({ data: { ...dto, invoiceNo } });
  }

  findAll(studentId?: string, status?: string) {
    return this.prisma.payment.findMany({
      where: {
        ...(studentId && { studentId }),
        ...(status && { status: status as any }),
      },
      include: { student: { select: { firstName: true, lastName: true, studentId: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const p = await this.prisma.payment.findUnique({
      where: { id },
      include: { student: true },
    });
    if (!p) throw new NotFoundException('Payment not found');
    return p;
  }

  async markPaid(id: string) {
    return this.prisma.payment.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date() },
    });
  }

  async getOverview() {
    const [total, paid, pending, overdue] = await Promise.all([
      this.prisma.payment.aggregate({ _sum: { amount: true } }),
      this.prisma.payment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
      this.prisma.payment.count({ where: { status: 'PENDING' } }),
      this.prisma.payment.count({ where: { status: 'OVERDUE' } }),
    ]);
    return {
      totalRevenue: total._sum.amount ?? 0,
      paidRevenue: paid._sum.amount ?? 0,
      pendingCount: pending,
      overdueCount: overdue,
    };
  }
}
