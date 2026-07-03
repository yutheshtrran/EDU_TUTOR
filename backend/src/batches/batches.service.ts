import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BatchesService {
  constructor(private prisma: PrismaService) {}

  create(dto: any) {
    return this.prisma.batch.create({ data: dto });
  }

  findAll() {
    return this.prisma.batch.findMany({
      include: {
        _count: { select: { students: true, teachers: true, courses: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const batch = await this.prisma.batch.findUnique({
      where: { id },
      include: {
        students: { include: { student: true } },
        teachers: { include: { teacher: true } },
        courses: { include: { course: true } },
      },
    });
    if (!batch) throw new NotFoundException('Batch not found');
    return batch;
  }

  update(id: string, dto: any) {
    return this.prisma.batch.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.batch.delete({ where: { id } });
    return { message: 'Batch deleted' };
  }

  async addStudent(batchId: string, studentId: string) {
    return this.prisma.batchEnrollment.upsert({
      where: { batchId_studentId: { batchId, studentId } },
      create: { batchId, studentId },
      update: {},
    });
  }

  async addTeacher(batchId: string, teacherId: string) {
    return this.prisma.batchTeacher.upsert({
      where: { batchId_teacherId: { batchId, teacherId } },
      create: { batchId, teacherId },
      update: {},
    });
  }
}
