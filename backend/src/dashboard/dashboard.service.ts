import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getAdminStats() {
    const [
      totalStudents, totalTeachers, totalCourses, activeBatches,
      totalRevenue, pendingPayments, recentEnrollments,
    ] = await Promise.all([
      this.prisma.student.count(),
      this.prisma.teacher.count(),
      this.prisma.course.count({ where: { isPublished: true } }),
      this.prisma.batch.count({ where: { isActive: true } }),
      this.prisma.payment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
      this.prisma.payment.count({ where: { status: 'PENDING' } }),
      this.prisma.enrollment.findMany({ take: 5, orderBy: { enrolledAt: 'desc' }, include: { student: true, course: true } }),
    ]);

    const attendanceStats = await this.prisma.attendance.groupBy({
      by: ['status'],
      _count: { status: true },
      where: { date: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
    });

    return {
      totalStudents,
      totalTeachers,
      totalCourses,
      activeBatches,
      totalRevenue: totalRevenue._sum.amount ?? 0,
      pendingPayments,
      recentEnrollments,
      attendanceStats,
    };
  }

  async getTeacherStats(teacherId: string) {
    const [courses, pendingGrading, batches] = await Promise.all([
      this.prisma.course.count({ where: { teacherId } }),
      this.prisma.assignmentSubmission.count({ where: { status: 'SUBMITTED', assignment: { courseId: { in: await this.prisma.course.findMany({ where: { teacherId }, select: { id: true } }).then((c) => c.map((x) => x.id)) } } } }),
      this.prisma.batchTeacher.count({ where: { teacherId } }),
    ]);
    return { courses, pendingGrading, batches };
  }

  async getStudentStats(studentId: string) {
    const [enrollments, attendance, upcomingExams, pendingAssignments] = await Promise.all([
      this.prisma.enrollment.count({ where: { studentId, isActive: true } }),
      this.prisma.attendance.findMany({ where: { studentId }, select: { status: true } }),
      this.prisma.exam.findMany({ where: { isPublished: true, startTime: { gte: new Date() } }, take: 3, orderBy: { startTime: 'asc' } }),
      this.prisma.assignmentSubmission.count({ where: { studentId, status: 'PENDING' } }),
    ]);

    const total = attendance.length;
    const present = attendance.filter((a) => a.status === 'PRESENT').length;
    const attendancePct = total ? Math.round((present / total) * 100) : 0;

    return { enrollments, attendancePct, upcomingExams, pendingAssignments };
  }

  async getParentStats(parentId: string) {
    const children = await this.prisma.parentStudent.findMany({
      where: { parentId },
      include: {
        student: {
          include: {
            attendances: { select: { status: true } },
            payments: { where: { status: { in: ['PENDING', 'OVERDUE'] } }, select: { id: true, amount: true, status: true } },
            results: { take: 3, orderBy: { createdAt: 'desc' } },
          },
        },
      },
    });
    return children.map(({ student }) => {
      const total = student.attendances.length;
      const present = student.attendances.filter((a) => a.status === 'PRESENT').length;
      return {
        student,
        attendancePct: total ? Math.round((present / total) * 100) : 0,
        outstandingPayments: student.payments,
      };
    });
  }
}
