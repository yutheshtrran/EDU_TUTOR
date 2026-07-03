import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ModulesService {
  constructor(private prisma: PrismaService) {}

  create(dto: any) {
    return this.prisma.module.create({ data: dto, include: { lessons: true } });
  }

  findBySubject(subjectId: string) {
    return this.prisma.module.findMany({
      where: { subjectId },
      orderBy: { order: 'asc' },
      include: { lessons: { orderBy: { order: 'asc' } } },
    });
  }

  update(id: string, dto: any) {
    return this.prisma.module.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.module.delete({ where: { id } });
    return { message: 'Module deleted' };
  }
}
