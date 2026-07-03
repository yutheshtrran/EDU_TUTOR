import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: any, teacherId: string) {
    return this.prisma.course.create({
      data: {
        title: dto.title,
        description: dto.description,
        thumbnail: dto.thumbnail,
        categoryId: dto.categoryId,
        teacherId,
      },
      include: { teacher: true, category: true },
    });
  }

  async findAll(query: PaginationDto) {
    const { limit = 10, search, skip } = query;
    const where = search
      ? { title: { contains: search, mode: 'insensitive' as any } }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        include: {
          teacher: { select: { firstName: true, lastName: true } },
          category: true,
          _count: { select: { subjects: true, enrollments: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.course.count({ where }),
    ]);

    return { data, total, page: query.page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        teacher: true,
        category: true,
        subjects: {
          orderBy: { order: 'asc' },
          include: { modules: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { order: 'asc' } } } } },
        },
        _count: { select: { enrollments: true } },
      },
    });
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  async update(id: string, dto: any) {
    const course = await this.prisma.course.findUnique({ where: { id } });
    if (!course) throw new NotFoundException('Course not found');
    return this.prisma.course.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.course.delete({ where: { id } });
    return { message: 'Course deleted' };
  }

  async publish(id: string) {
    return this.prisma.course.update({ where: { id }, data: { isPublished: true } });
  }

  async enroll(courseId: string, studentId: string) {
    return this.prisma.enrollment.upsert({
      where: { studentId_courseId: { studentId, courseId } },
      create: { studentId, courseId },
      update: { isActive: true },
    });
  }

  async getCategories() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  async createCategory(dto: any) {
    return this.prisma.category.create({ data: dto });
  }
}
