import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const GRADE_SCALE = [
  { min: 90, grade: 'A+', gpa: 4.0 },
  { min: 80, grade: 'A', gpa: 3.7 },
  { min: 70, grade: 'B', gpa: 3.0 },
  { min: 60, grade: 'C', gpa: 2.0 },
  { min: 50, grade: 'D', gpa: 1.0 },
  { min: 0, grade: 'F', gpa: 0.0 },
];

function calcGrade(marks: number, max: number) {
  const pct = (marks / max) * 100;
  const g = GRADE_SCALE.find((s) => pct >= s.min);
  return { grade: g?.grade ?? 'F', gpa: g?.gpa ?? 0 };
}

@Injectable()
export class ResultsService {
  constructor(private prisma: PrismaService) {}

  async publish(dto: any) {
    const { grade, gpa } = calcGrade(dto.marksObtained, dto.maxMarks);
    return this.prisma.result.create({
      data: { ...dto, grade, gpa, publishedAt: new Date() },
    });
  }

  async getByStudent(studentId: string) {
    const results = await this.prisma.result.findMany({
      where: { studentId },
      include: { exam: { select: { title: true, type: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const avg = results.reduce((s, r) => s + (r.marksObtained / r.maxMarks) * 100, 0) / (results.length || 1);
    return { results, average: Math.round(avg * 100) / 100 };
  }

  async getByExam(examId: string) {
    const results = await this.prisma.result.findMany({
      where: { examId },
      include: { student: { select: { firstName: true, lastName: true, studentId: true } } },
      orderBy: { marksObtained: 'desc' },
    });
    return results.map((r, i) => ({ ...r, rank: i + 1 }));
  }

  async getReport(batchId?: string) {
    return this.prisma.result.groupBy({
      by: ['studentId'],
      _avg: { marksObtained: true },
      _count: { id: true },
    });
  }
}
