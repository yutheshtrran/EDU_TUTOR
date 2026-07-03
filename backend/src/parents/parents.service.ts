import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class ParentsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: any) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new BadRequestException('Email already registered');

    const hashed = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashed,
        role: 'PARENT',
        isEmailVerified: true,
        parent: {
          create: {
            firstName: dto.firstName,
            lastName: dto.lastName,
            phone: dto.phone,
            address: dto.address,
          },
        },
      },
      include: { parent: true },
    });
    const { password, ...safe } = user;
    return safe;
  }

  async findAll(query: PaginationDto) {
    const { limit = 10, skip } = query;
    const [data, total] = await Promise.all([
      this.prisma.parent.findMany({
        skip,
        take: limit,
        include: {
          user: { select: { email: true, isActive: true } },
          children: { include: { student: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.parent.count(),
    ]);
    return { data, total, page: query.page, limit, totalPages: Math.ceil(total / limit) };
  }

  async update(id: string, dto: any) {
    const parent = await this.prisma.parent.findUnique({ where: { id } });
    if (!parent) throw new NotFoundException('Parent not found');
    return this.prisma.parent.update({
      where: { id },
      data: { firstName: dto.firstName, lastName: dto.lastName, phone: dto.phone, address: dto.address },
    });
  }

  async remove(id: string) {
    const parent = await this.prisma.parent.findUnique({ where: { id } });
    if (!parent) throw new NotFoundException('Parent not found');
    await this.prisma.user.delete({ where: { id: parent.userId } });
    return { message: 'Parent deleted' };
  }

  async findOne(id: string) {
    const parent = await this.prisma.parent.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, isActive: true } },
        children: {
          include: {
            student: {
              include: {
                attendances: { take: 10, orderBy: { date: 'desc' } },
                results: { take: 5, orderBy: { createdAt: 'desc' } },
                payments: { take: 5, orderBy: { createdAt: 'desc' } },
              },
            },
          },
        },
      },
    });
    if (!parent) throw new NotFoundException('Parent not found');
    return parent;
  }
}
