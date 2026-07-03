'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, ClipboardList,
  Calendar, FileText, Award, CreditCard, Bell, Settings, LogOut,
  ChevronRight, School, UserCheck, BookMarked,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils';

const adminNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/students', label: 'Students', icon: GraduationCap },
  { href: '/teachers', label: 'Teachers', icon: UserCheck },
  { href: '/parents', label: 'Parents', icon: Users },
  { href: '/batches', label: 'Batches', icon: School },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/attendance', label: 'Attendance', icon: Calendar },
  { href: '/assignments', label: 'Assignments', icon: ClipboardList },
  { href: '/exams', label: 'Exams', icon: FileText },
  { href: '/results', label: 'Results', icon: Award },
  { href: '/payments', label: 'Payments', icon: CreditCard },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const teacherNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/courses', label: 'My Courses', icon: BookOpen },
  { href: '/attendance', label: 'Attendance', icon: Calendar },
  { href: '/assignments', label: 'Assignments', icon: ClipboardList },
  { href: '/exams', label: 'Exams', icon: FileText },
  { href: '/results', label: 'Results', icon: Award },
  { href: '/notifications', label: 'Notifications', icon: Bell },
];

const studentNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/courses', label: 'My Courses', icon: BookOpen },
  { href: '/attendance', label: 'Attendance', icon: Calendar },
  { href: '/assignments', label: 'Assignments', icon: ClipboardList },
  { href: '/exams', label: 'Exams', icon: FileText },
  { href: '/results', label: 'My Results', icon: Award },
  { href: '/payments', label: 'Fee Status', icon: CreditCard },
  { href: '/notifications', label: 'Notifications', icon: Bell },
];

const parentNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/attendance', label: 'Attendance', icon: Calendar },
  { href: '/results', label: 'Results', icon: Award },
  { href: '/payments', label: 'Fee Status', icon: CreditCard },
  { href: '/notifications', label: 'Notifications', icon: Bell },
];

const navMap: Record<string, typeof adminNav> = {
  SUPER_ADMIN: adminNav,
  TEACHER: teacherNav,
  STUDENT: studentNav,
  PARENT: parentNav,
};

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const nav = navMap[user?.role ?? 'STUDENT'] ?? studentNav;

  return (
    <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-white dark:bg-gray-950">
      <div className="flex h-16 items-center justify-center border-b px-4">
        <Image src="/logo.png" alt="EduTution LMS" width={160} height={48} className="object-contain" priority />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {active && <ChevronRight className="ml-auto h-4 w-4" />}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user?.profilePhoto} />
            <AvatarFallback className="text-xs">
              {getInitials(user?.student?.firstName ?? user?.teacher?.firstName ?? user?.email ?? 'U')}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {user?.student?.firstName ?? user?.teacher?.firstName ?? 'User'}
            </p>
            <p className="text-xs text-muted-foreground truncate">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
