'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, BookOpen, Users, Eye, Pencil, Trash2, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

const courseSchema = z.object({
  title: z.string().min(1, 'Required'),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  teacherId: z.string().optional(),
});

type CourseForm = z.infer<typeof courseSchema>;

export default function CoursesPage() {
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editCourse, setEditCourse] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['courses', search],
    queryFn: async () => {
      const { data } = await api.get('/courses', { params: { search, limit: 20 } });
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get('/courses/categories');
      return data as any[];
    },
  });

  const { data: teachers } = useQuery({
    queryKey: ['teachers-list'],
    queryFn: async () => {
      const { data } = await api.get('/teachers', { params: { limit: 100 } });
      return data.data as any[];
    },
  });

  const form = useForm<CourseForm>({ resolver: zodResolver(courseSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: CourseForm) => api.post('/courses', dto),
    onSuccess: () => {
      toast.success('Course created');
      setCreateOpen(false);
      form.reset();
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to create course'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: CourseForm }) => api.patch(`/courses/${id}`, dto),
    onSuccess: () => {
      toast.success('Course updated');
      setEditCourse(null);
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to update course'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/courses/${id}`),
    onSuccess: () => {
      toast.success('Course deleted');
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: () => toast.error('Failed to delete course'),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => api.post(`/courses/${id}/publish`),
    onSuccess: () => {
      toast.success('Course published');
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: () => toast.error('Failed to publish course'),
  });

  function openEdit(c: any) {
    setEditCourse(c);
    form.setValue('title', c.title);
    form.setValue('description', c.description ?? '');
    form.setValue('categoryId', c.categoryId ?? '');
    form.setValue('teacherId', c.teacherId ?? '');
  }

  const CourseFormFields = ({ f }: { f: typeof form }) => (
    <>
      <div className="space-y-1">
        <Label>Title *</Label>
        <Input {...f.register('title')} />
        {f.formState.errors.title && <p className="text-xs text-destructive">{f.formState.errors.title.message}</p>}
      </div>
      <div className="space-y-1">
        <Label>Description</Label>
        <Textarea {...f.register('description')} rows={3} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Category</Label>
          <select {...f.register('categoryId')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            <option value="">Select category</option>
            {(categories ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label>Teacher</Label>
          <select {...f.register('teacherId')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            <option value="">Select teacher</option>
            {(teachers ?? []).map((t: any) => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}
          </select>
        </div>
      </div>
    </>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Courses</h1>
          <p className="text-muted-foreground">Manage all courses and curriculum</p>
        </div>
        <Button onClick={() => { form.reset(); setCreateOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> New Course
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data?.data ?? []).map((course: any) => (
            <Card key={course.id} className="group hover:shadow-md transition-shadow">
              <div className="h-36 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-t-xl flex items-center justify-center relative">
                <BookOpen className="h-12 w-12 text-white/80" />
                <div className="absolute top-2 right-2 flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7 bg-white/20 hover:bg-white/40 text-white" onClick={() => openEdit(course)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 bg-white/20 hover:bg-red-500/60 text-white" onClick={() => { if (confirm(`Delete "${course.title}"?`)) deleteMutation.mutate(course.id); }}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-tight">{course.title}</CardTitle>
                  <Badge variant={course.isPublished ? 'success' : 'secondary'}>{course.isPublished ? 'Published' : 'Draft'}</Badge>
                </div>
                <CardDescription className="line-clamp-2">{course.description}</CardDescription>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{course._count?.enrollments ?? 0} enrolled</span>
                  <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{course._count?.subjects ?? 0} subjects</span>
                </div>
                {course.teacher && <p className="text-xs text-muted-foreground mt-2">By {course.teacher.firstName} {course.teacher.lastName}</p>}
              </CardContent>
              <CardFooter className="gap-2">
                <Button variant="outline" size="sm" className="flex-1" asChild>
                  <Link href={`/courses/${course.id}`}><Eye className="h-4 w-4 mr-1" /> View</Link>
                </Button>
                {!course.isPublished && (
                  <Button size="sm" className="flex-1" onClick={() => publishMutation.mutate(course.id)} disabled={publishMutation.isPending}>
                    Publish
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && (data?.data ?? []).length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No courses yet</p>
          <p className="text-sm">Create your first course to get started</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>New Course</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <CourseFormFields f={form} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Course
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editCourse} onOpenChange={(o) => !o && setEditCourse(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit Course</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => updateMutation.mutate({ id: editCourse.id, dto: d }))} className="space-y-4">
            <CourseFormFields f={form} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditCourse(null)}>Cancel</Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
