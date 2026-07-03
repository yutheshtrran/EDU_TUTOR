'use client';
import { useQuery } from '@tanstack/react-query';
import { Users, GraduationCap, BookOpen, DollarSign, TrendingUp, Calendar, Clock, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { StatCard } from '@/components/dashboard/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/store/auth.store';
import api from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

const COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981'];

export default function DashboardPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const isTeacher = user?.role === 'TEACHER';

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard', user?.role],
    queryFn: async () => {
      const endpoint = isAdmin ? '/dashboard/admin' : isTeacher ? '/dashboard/teacher' : user?.role === 'PARENT' ? '/dashboard/parent' : '/dashboard/student';
      const { data } = await api.get(endpoint);
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (isAdmin) {
    const attendanceData = (stats?.attendanceStats ?? []).map((s: any) => ({
      name: s.status,
      value: s._count.status,
    }));

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's what's happening today.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Students" value={stats?.totalStudents ?? 0} icon={GraduationCap} color="blue" trend={{ value: 12, positive: true }} />
          <StatCard title="Total Teachers" value={stats?.totalTeachers ?? 0} icon={Users} color="purple" />
          <StatCard title="Active Courses" value={stats?.totalCourses ?? 0} icon={BookOpen} color="green" />
          <StatCard title="Monthly Revenue" value={formatCurrency(stats?.totalRevenue ?? 0)} icon={DollarSign} color="orange" trend={{ value: 8, positive: true }} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Attendance Overview (Last 30 days)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={attendanceData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {attendanceData.map((_: any, index: number) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Enrollments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(stats?.recentEnrollments ?? []).map((e: any) => (
                  <div key={e.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{e.student?.firstName} {e.student?.lastName}</p>
                      <p className="text-xs text-muted-foreground">{e.course?.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{formatDate(e.enrolledAt)}</p>
                  </div>
                ))}
                {(stats?.recentEnrollments ?? []).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No recent enrollments</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="rounded-xl bg-yellow-100 p-3 text-yellow-600">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending Payments</p>
                <p className="text-2xl font-bold">{stats?.pendingPayments ?? 0}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="rounded-xl bg-green-100 p-3 text-green-600">
                <CheckCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Batches</p>
                <p className="text-2xl font-bold">{stats?.activeBatches ?? 0}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isTeacher) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Teacher Dashboard</h1>
          <p className="text-muted-foreground">Manage your courses and students.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="My Courses" value={stats?.courses ?? 0} icon={BookOpen} color="blue" />
          <StatCard title="Pending Grading" value={stats?.pendingGrading ?? 0} icon={Clock} color="orange" />
          <StatCard title="My Batches" value={stats?.batches ?? 0} icon={Users} color="purple" />
        </div>
      </div>
    );
  }

  if (user?.role === 'STUDENT') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Student Dashboard</h1>
          <p className="text-muted-foreground">Track your learning progress.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Enrolled Courses" value={stats?.enrollments ?? 0} icon={BookOpen} color="blue" />
          <StatCard title="Attendance" value={`${stats?.attendancePct ?? 0}%`} icon={Calendar} color="green" />
          <StatCard title="Upcoming Exams" value={stats?.upcomingExams?.length ?? 0} icon={TrendingUp} color="purple" />
          <StatCard title="Pending Assignments" value={stats?.pendingAssignments ?? 0} icon={Clock} color="orange" />
        </div>
        {(stats?.upcomingExams ?? []).length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Upcoming Exams</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.upcomingExams.map((exam: any) => (
                  <div key={exam.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{exam.title}</p>
                      <p className="text-xs text-muted-foreground">{exam.type} • {exam.duration} min</p>
                    </div>
                    {exam.startTime && <p className="text-xs text-muted-foreground">{formatDate(exam.startTime)}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // Parent
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Parent Dashboard</h1>
        <p className="text-muted-foreground">Monitor your child's progress.</p>
      </div>
      {(stats ?? []).map((child: any) => (
        <Card key={child.student.id}>
          <CardHeader>
            <CardTitle>{child.student.firstName} {child.student.lastName}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold text-green-600">{child.attendancePct}%</p>
                <p className="text-xs text-muted-foreground">Attendance</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold text-orange-600">{child.outstandingPayments.length}</p>
                <p className="text-xs text-muted-foreground">Pending Fees</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-2xl font-bold text-blue-600">{child.student.results?.length ?? 0}</p>
                <p className="text-xs text-muted-foreground">Results</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
