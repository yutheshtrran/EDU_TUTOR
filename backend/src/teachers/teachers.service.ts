import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class TeachersService {
  constructor(private prisma: PrismaService) {}

  async create(dto: any) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new BadRequestException('Email already registered');

    const count = await this.prisma.teacher.count();
    const teacherId = `TCH${String(count + 1).padStart(4, '0')}`;
    const hashed = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashed,
        role: 'TEACHER',
        isEmailVerified: true,
        teacher: {
          create: {
            teacherId,
            firstName: dto.firstName,
            lastName: dto.lastName,
            qualification: dto.qualification,
            phone: dto.phone,
            address: dto.address,
            bio: dto.bio,
          },
        },
      },
      include: { teacher: true },
    });
    const { password, ...safe } = user;
    return safe;
  }

  async findAll(query: PaginationDto) {
    const { limit = 10, search, skip } = query;
    const where = search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' as any } },
            { lastName: { contains: search, mode: 'insensitive' as any } },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.teacher.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: { select: { email: true, isActive: true, profilePhoto: true } },
          subjects: { include: { subject: { include: { course: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.teacher.count({ where }),
    ]);

    return { data, total, page: query.page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const teacher = await this.prisma.teacher.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, isActive: true, profilePhoto: true } },
        subjects: { include: { subject: true } },
        batches: { include: { batch: true } },
        courses: true,
      },
    });
    if (!teacher) throw new NotFoundException('Teacher not found');
    return teacher;
  }

  async update(id: string, dto: any) {
    const teacher = await this.prisma.teacher.findUnique({ where: { id } });
    if (!teacher) throw new NotFoundException('Teacher not found');
    return this.prisma.teacher.update({
      where: { id },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        qualification: dto.qualification,
        phone: dto.phone,
        address: dto.address,
        bio: dto.bio,
      },
    });
  }

  async remove(id: string) {
    const teacher = await this.prisma.teacher.findUnique({ where: { id } });
    if (!teacher) throw new NotFoundException('Teacher not found');
    await this.prisma.user.delete({ where: { id: teacher.userId } });
    return { message: 'Teacher deleted' };
  }
}
