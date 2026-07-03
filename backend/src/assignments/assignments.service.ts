import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AssignmentsService {
  constructor(private prisma: PrismaService) {}

  create(dto: any) {
    return this.prisma.assignment.create({ data: dto });
  }

  findAll(courseId?: string, batchId?: string) {
    return this.prisma.assignment.findMany({
      where: {
        ...(courseId && { courseId }),
        ...(batchId && { batchId }),
      },
      include: { _count: { select: { submissions: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const a = await this.prisma.assignment.findUnique({
      where: { id },
      include: { submissions: { include: { student: true } } },
    });
    if (!a) throw new NotFoundException('Assignment not found');
    return a;
  }

  update(id: string, dto: any) {
    return this.prisma.assignment.update({ where: { id }, data: dto });
  }

  async submit(assignmentId: string, studentId: string, dto: any) {
    return this.prisma.assignmentSubmission.upsert({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      create: { assignmentId, studentId, ...dto, status: 'SUBMITTED', submittedAt: new Date() },
      update: { ...dto, status: 'SUBMITTED', submittedAt: new Date() },
    });
  }

  async grade(submissionId: string, dto: { marksObtained: number; feedback?: string }) {
    return this.prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: { ...dto, status: 'GRADED', gradedAt: new Date() },
    });
  }
}
