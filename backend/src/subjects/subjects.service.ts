import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SubjectsService {
  constructor(private prisma: PrismaService) {}

  create(dto: any) {
    return this.prisma.subject.create({ data: dto });
  }

  findByCourse(courseId: string) {
    return this.prisma.subject.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      include: { modules: { orderBy: { order: 'asc' } } },
    });
  }

  async update(id: string, dto: any) {
    return this.prisma.subject.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.subject.delete({ where: { id } });
    return { message: 'Subject deleted' };
  }
}
