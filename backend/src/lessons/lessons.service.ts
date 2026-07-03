import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LessonsService {
  constructor(private prisma: PrismaService) {}

  create(dto: any) {
    return this.prisma.lesson.create({ data: dto });
  }

  findByModule(moduleId: string) {
    return this.prisma.lesson.findMany({
      where: { moduleId },
      orderBy: { order: 'asc' },
    });
  }

  async findOne(id: string) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id } });
    if (!lesson) throw new NotFoundException('Lesson not found');
    return lesson;
  }

  update(id: string, dto: any) {
    return this.prisma.lesson.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.lesson.delete({ where: { id } });
    return { message: 'Lesson deleted' };
  }

  async trackProgress(studentId: string, lessonId: string, data: any) {
    return this.prisma.lessonProgress.upsert({
      where: { studentId_lessonId: { studentId, lessonId } },
      create: { studentId, lessonId, ...data },
      update: data,
    });
  }
}
