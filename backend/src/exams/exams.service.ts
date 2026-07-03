import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ExamsService {
  constructor(private prisma: PrismaService) {}

  create(dto: any) {
    return this.prisma.exam.create({ data: dto });
  }

  findAll(courseId?: string, batchId?: string) {
    return this.prisma.exam.findMany({
      where: {
        ...(courseId && { courseId }),
        ...(batchId && { batchId }),
      },
      include: { _count: { select: { questions: true, attempts: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const exam = await this.prisma.exam.findUnique({
      where: { id },
      include: { questions: { include: { question: true }, orderBy: { order: 'asc' } } },
    });
    if (!exam) throw new NotFoundException('Exam not found');
    return exam;
  }

  update(id: string, dto: any) {
    return this.prisma.exam.update({ where: { id }, data: dto });
  }

  async addQuestion(examId: string, questionId: string, order?: number) {
    return this.prisma.questionExam.upsert({
      where: { examId_questionId: { examId, questionId } },
      create: { examId, questionId, order: order ?? 0 },
      update: { order: order ?? 0 },
    });
  }

  async startAttempt(examId: string, studentId: string) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');
    const existing = await this.prisma.examAttempt.findUnique({
      where: { examId_studentId: { examId, studentId } },
    });
    if (existing && existing.status === 'SUBMITTED') throw new BadRequestException('Already submitted');
    return this.prisma.examAttempt.upsert({
      where: { examId_studentId: { examId, studentId } },
      create: { examId, studentId, status: 'IN_PROGRESS' },
      update: { status: 'IN_PROGRESS' },
    });
  }

  async submitAttempt(attemptId: string, answers: any) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { exam: { include: { questions: { include: { question: true } } } } },
    });
    if (!attempt) throw new NotFoundException('Attempt not found');

    let autoScore = 0;
    const exam = attempt.exam;
    for (const qe of exam.questions) {
      const q = qe.question;
      const answer = answers[q.id];
      if ((q.type === 'MCQ' || q.type === 'TRUE_FALSE') && answer === q.correctAnswer) {
        autoScore += qe.marks ?? q.marks;
      }
    }

    return this.prisma.examAttempt.update({
      where: { id: attemptId },
      data: { answers, score: autoScore, status: 'SUBMITTED', submittedAt: new Date() },
    });
  }

  async createQuestion(dto: any) {
    return this.prisma.question.create({ data: dto });
  }

  async getQuestions(search?: string, type?: string, difficulty?: string) {
    return this.prisma.question.findMany({
      where: {
        ...(search && { text: { contains: search, mode: 'insensitive' as any } }),
        ...(type && { type: type as any }),
        ...(difficulty && { difficulty: difficulty as any }),
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
