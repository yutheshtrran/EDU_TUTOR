import { PrismaClient, Role, Gender } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const hash = (p: string) => bcrypt.hash(p, 12);

  // Super Admin
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@lms.com' },
    update: {},
    create: {
      email: 'admin@lms.com',
      password: await hash('Admin@123'),
      role: Role.SUPER_ADMIN,
      isEmailVerified: true,
    },
  });
  console.log('✓ Admin created:', adminUser.email);

  // Teacher
  const teacherUser = await prisma.user.upsert({
    where: { email: 'teacher@lms.com' },
    update: {},
    create: {
      email: 'teacher@lms.com',
      password: await hash('Teacher@123'),
      role: Role.TEACHER,
      isEmailVerified: true,
      teacher: {
        create: {
          teacherId: 'TCH0001',
          firstName: 'Sarah',
          lastName: 'Johnson',
          qualification: 'M.Sc Mathematics',
          phone: '+1-555-0101',
          bio: 'Experienced mathematics and science teacher with 10+ years.',
        },
      },
    },
    include: { teacher: true },
  });
  console.log('✓ Teacher created:', teacherUser.email);

  // Parent
  const parentUser = await prisma.user.upsert({
    where: { email: 'parent@lms.com' },
    update: {},
    create: {
      email: 'parent@lms.com',
      password: await hash('Parent@123'),
      role: Role.PARENT,
      isEmailVerified: true,
      parent: {
        create: {
          firstName: 'Robert',
          lastName: 'Chen',
          phone: '+1-555-0202',
        },
      },
    },
    include: { parent: true },
  });
  console.log('✓ Parent created:', parentUser.email);

  // Student
  const studentUser = await prisma.user.upsert({
    where: { email: 'student@lms.com' },
    update: {},
    create: {
      email: 'student@lms.com',
      password: await hash('Student@123'),
      role: Role.STUDENT,
      isEmailVerified: true,
      student: {
        create: {
          studentId: 'STU0001',
          firstName: 'Emily',
          lastName: 'Chen',
          dateOfBirth: new Date('2010-03-15'),
          gender: Gender.FEMALE,
          phone: '+1-555-0303',
          address: '123 Learning Street, Education City',
        },
      },
    },
    include: { student: true },
  });
  console.log('✓ Student created:', studentUser.email);

  // Link parent to student
  if (parentUser.parent && studentUser.student) {
    await prisma.parentStudent.upsert({
      where: { parentId_studentId: { parentId: parentUser.parent.id, studentId: studentUser.student.id } },
      create: { parentId: parentUser.parent.id, studentId: studentUser.student.id, relation: 'Parent' },
      update: {},
    });
  }

  // Categories
  const categories = await Promise.all(
    ['Mathematics', 'Science', 'English', 'Computer Science', 'Arts'].map((name) =>
      prisma.category.upsert({
        where: { name },
        create: { name, description: `${name} courses` },
        update: {},
      }),
    ),
  );
  console.log('✓ Categories created');

  const teacher = teacherUser.teacher!;

  // Course
  const course = await prisma.course.create({
    data: {
      title: 'Advanced Mathematics',
      description: 'Comprehensive mathematics course covering algebra, calculus, and statistics.',
      teacherId: teacher.id,
      categoryId: categories[0].id,
      isPublished: true,
    },
  });

  // Subject → Module → Lessons
  const subject = await prisma.subject.create({
    data: {
      courseId: course.id,
      title: 'Algebra',
      description: 'Fundamentals of algebra',
      order: 1,
    },
  });

  const module = await prisma.module.create({
    data: {
      subjectId: subject.id,
      title: 'Linear Equations',
      order: 1,
    },
  });

  await prisma.lesson.createMany({
    data: [
      { moduleId: module.id, title: 'Introduction to Linear Equations', type: 'VIDEO', duration: 30, order: 1, isPublished: true },
      { moduleId: module.id, title: 'Solving One-Variable Equations', type: 'PDF', order: 2, isPublished: true },
      { moduleId: module.id, title: 'Practice Problems', type: 'DOCUMENT', order: 3, isPublished: true },
    ],
  });
  console.log('✓ Course, subject, module, lessons created');

  // Batch
  const batch = await prisma.batch.create({
    data: {
      name: 'Batch 2024-A',
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-12-15'),
      isActive: true,
    },
  });

  if (studentUser.student) {
    await prisma.batchEnrollment.upsert({
      where: { batchId_studentId: { batchId: batch.id, studentId: studentUser.student.id } },
      create: { batchId: batch.id, studentId: studentUser.student.id },
      update: {},
    });

    await prisma.batchTeacher.upsert({
      where: { batchId_teacherId: { batchId: batch.id, teacherId: teacher.id } },
      create: { batchId: batch.id, teacherId: teacher.id },
      update: {},
    });

    // Enrollment
    await prisma.enrollment.upsert({
      where: { studentId_courseId: { studentId: studentUser.student.id, courseId: course.id } },
      create: { studentId: studentUser.student.id, courseId: course.id },
      update: {},
    });

    // Attendance records (last 7 days)
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      await prisma.attendance.upsert({
        where: { studentId_date_batchId: { studentId: studentUser.student.id, date, batchId: batch.id } },
        create: {
          studentId: studentUser.student.id,
          teacherId: teacher.id,
          batchId: batch.id,
          date,
          status: i % 5 === 0 ? 'ABSENT' : 'PRESENT',
        },
        update: {},
      });
    }

    // Payment
    await prisma.payment.create({
      data: {
        studentId: studentUser.student.id,
        type: 'MONTHLY_FEE',
        amount: 1500,
        status: 'PAID',
        invoiceNo: 'INV000001',
        description: 'Monthly tuition fee - January 2024',
        paidAt: new Date(),
        month: 1,
        year: 2024,
      },
    });

    await prisma.payment.create({
      data: {
        studentId: studentUser.student.id,
        type: 'MONTHLY_FEE',
        amount: 1500,
        status: 'PENDING',
        invoiceNo: 'INV000002',
        description: 'Monthly tuition fee - February 2024',
        dueDate: new Date('2024-02-28'),
        month: 2,
        year: 2024,
      },
    });
  }

  // Exam + Questions
  const exam = await prisma.exam.create({
    data: {
      courseId: course.id,
      batchId: batch.id,
      title: 'Mid-Term Algebra Exam',
      type: 'MCQ',
      duration: 60,
      maxMarks: 100,
      passingMarks: 50,
      isPublished: true,
      startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const q1 = await prisma.question.create({
    data: {
      type: 'MCQ',
      difficulty: 'EASY',
      text: 'What is the solution to 2x + 4 = 10?',
      options: { A: '2', B: '3', C: '4', D: '5' },
      correctAnswer: 'B',
      marks: 10,
    },
  });

  const q2 = await prisma.question.create({
    data: {
      type: 'MCQ',
      difficulty: 'MEDIUM',
      text: 'If 3x - 7 = 14, what is x?',
      options: { A: '5', B: '7', C: '9', D: '11' },
      correctAnswer: 'B',
      marks: 10,
    },
  });

  await prisma.questionExam.createMany({
    data: [
      { examId: exam.id, questionId: q1.id, order: 1, marks: 50 },
      { examId: exam.id, questionId: q2.id, order: 2, marks: 50 },
    ],
  });
  console.log('✓ Exam and questions created');

  // Assignment
  await prisma.assignment.create({
    data: {
      courseId: course.id,
      batchId: batch.id,
      title: 'Algebra Practice Set 1',
      description: 'Solve the given set of linear equation problems.',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      maxMarks: 100,
      isPublished: true,
    },
  });
  console.log('✓ Assignment created');

  console.log('\n✅ Seeding complete!\n');
  console.log('Login credentials:');
  console.log('  Admin:   admin@lms.com    / Admin@123');
  console.log('  Teacher: teacher@lms.com  / Teacher@123');
  console.log('  Student: student@lms.com  / Student@123');
  console.log('  Parent:  parent@lms.com   / Parent@123');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
