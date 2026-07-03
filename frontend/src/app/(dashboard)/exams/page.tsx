'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileText, Clock, Award, Users, Plus, Pencil, Trash2, Loader2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAuthStore } from '@/store/auth.store';
import { formatDate } from '@/lib/utils';

const examSchema = z.object({
  title: z.string().min(1, 'Required'),
  type: z.string().min(1, 'Required'),
  duration: z.coerce.number().min(1),
  maxMarks: z.coerce.number().min(1),
  passingMarks: z.coerce.number().min(0),
  courseId: z.string().optional(),
  batchId: z.string().optional(),
  startTime: z.string().optional(),
  isPublished: z.boolean().optional().default(false),
});

type ExamForm = z.infer<typeof examSchema>;

const EXAM_TYPES = ['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'ESSAY', 'MIXED'];

const typeColor: Record<string, string> = {
  MCQ: 'bg-blue-100 text-blue-700',
  TRUE_FALSE: 'bg-green-100 text-green-700',
  SHORT_ANSWER: 'bg-purple-100 text-purple-700',
  ESSAY: 'bg-orange-100 text-orange-700',
  MIXED: 'bg-gray-100 text-gray-700',
};

export default function ExamsPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const [createOpen, setCreateOpen] = useState(false);
  const [editExam, setEditExam] = useState<any>(null);
  const [viewExam, setViewExam] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['exams'],
    queryFn: async () => {
      const { data } = await api.get('/exams');
      return data as any[];
    },
  });

  const { data: courses } = useQuery({
    queryKey: ['courses-list'],
    queryFn: async () => {
      const { data } = await api.get('/courses', { params: { limit: 100 } });
      return data.data as any[];
    },
    enabled: isAdmin || isTeacher,
  });

  const { data: batches } = useQuery({
    queryKey: ['batches'],
    queryFn: async () => {
      const { data } = await api.get('/batches');
      return data as any[];
    },
    enabled: isAdmin || isTeacher,
  });

  const { data: examDetail } = useQuery({
    queryKey: ['exam-detail', viewExam?.id],
    queryFn: async () => {
      const { data } = await api.get(`/exams/${viewExam.id}`);
      return data;
    },
    enabled: !!viewExam,
  });

  const form = useForm<ExamForm>({ resolver: zodResolver(examSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: ExamForm) => api.post('/exams', { ...dto, startTime: dto.startTime ? new Date(dto.startTime).toISOString() : undefined }),
    onSuccess: () => {
      toast.success('Exam created');
      setCreateOpen(false);
      form.reset();
      qc.invalidateQueries({ queryKey: ['exams'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: ExamForm }) =>
      api.patch(`/exams/${id}`, { ...dto, startTime: dto.startTime ? new Date(dto.startTime).toISOString() : undefined }),
    onSuccess: () => {
      toast.success('Exam updated');
      setEditExam(null);
      qc.invalidateQueries({ queryKey: ['exams'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  function openEdit(e: any) {
    setEditExam(e);
    form.setValue('title', e.title);
    form.setValue('type', e.type);
    form.setValue('duration', e.duration);
    form.setValue('maxMarks', e.maxMarks);
    form.setValue('passingMarks', e.passingMarks);
    form.setValue('courseId', e.courseId ?? '');
    form.setValue('batchId', e.batchId ?? '');
    form.setValue('startTime', e.startTime ? e.startTime.slice(0, 16) : '');
    form.setValue('isPublished', e.isPublished);
  }

  const FormFields = () => (
    <>
      <div className="space-y-1">
        <Label>Title *</Label>
        <Input {...form.register('title')} />
        {form.formState.errors.title && <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Exam Type *</Label>
          <select {...form.register('type')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="">Select type</option>
            {EXAM_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', '/')}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label>Duration (min) *</Label>
          <Input type="number" {...form.register('duration')} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Max Marks *</Label>
          <Input type="number" {...form.register('maxMarks')} />
        </div>
        <div className="space-y-1">
          <Label>Passing Marks *</Label>
          <Input type="number" {...form.register('passingMarks')} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Course</Label>
          <select {...form.register('courseId')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="">All courses</option>
            {(courses ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label>Batch</Label>
          <select {...form.register('batchId')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="">All batches</option>
            {(batches ?? []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <Label>Start Time</Label>
        <Input type="datetime-local" {...form.register('startTime')} />
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="examPublished" {...form.register('isPublished')} className="h-4 w-4" />
        <Label htmlFor="examPublished">Publish immediately</Label>
      </div>
    </>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Exams</h1>
          <p className="text-muted-foreground">Manage examinations and assessments</p>
        </div>
        {(isAdmin || isTeacher) && (
          <Button onClick={() => { form.reset({ duration: 60, maxMarks: 100, passingMarks: 50 }); setCreateOpen(true); }}>
            <Plus className="h-4 w-4 mr-1" /> Create Exam
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data ?? []).map((exam: any) => (
            <Card key={exam.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-tight">{exam.title}</CardTitle>
                  <Badge variant={exam.isPublished ? 'success' : 'secondary'}>{exam.isPublished ? 'Published' : 'Draft'}</Badge>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColor[exam.type] ?? 'bg-gray-100 text-gray-700'}`}>
                    {exam.type?.replace('_', '/')}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="pb-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground"><Clock className="h-3.5 w-3.5" />{exam.duration} min</div>
                  <div className="flex items-center gap-2 text-muted-foreground"><Award className="h-3.5 w-3.5" />{exam.maxMarks} marks</div>
                  <div className="flex items-center gap-2 text-muted-foreground"><FileText className="h-3.5 w-3.5" />{exam._count?.questions ?? 0} questions</div>
                  <div className="flex items-center gap-2 text-muted-foreground"><Users className="h-3.5 w-3.5" />{exam._count?.attempts ?? 0} attempts</div>
                </div>
                {exam.startTime && <p className="text-xs text-muted-foreground mt-3">Starts: {formatDate(exam.startTime)}</p>}
              </CardContent>
              <CardFooter className="gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setViewExam(exam)}>
                  <Eye className="h-3.5 w-3.5 mr-1" /> {isStudent ? 'Take Exam' : 'Details'}
                </Button>
                {(isAdmin || isTeacher) && (
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(exam)}><Pencil className="h-3.5 w-3.5" /></Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && (data ?? []).length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No exams yet</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create Exam</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <FormFields />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Exam
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editExam} onOpenChange={(o) => !o && setEditExam(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Exam</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => updateMutation.mutate({ id: editExam.id, dto: d }))} className="space-y-4">
            <FormFields />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditExam(null)}>Cancel</Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Exam Details Dialog */}
      <Dialog open={!!viewExam} onOpenChange={(o) => !o && setViewExam(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{viewExam?.title}</DialogTitle></DialogHeader>
          {examDetail && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 bg-muted/50 rounded-lg text-center"><p className="font-bold">{examDetail.duration} min</p><p className="text-xs text-muted-foreground">Duration</p></div>
                <div className="p-3 bg-muted/50 rounded-lg text-center"><p className="font-bold">{examDetail.maxMarks}</p><p className="text-xs text-muted-foreground">Max Marks</p></div>
                <div className="p-3 bg-muted/50 rounded-lg text-center"><p className="font-bold">{examDetail.passingMarks}</p><p className="text-xs text-muted-foreground">Passing</p></div>
                <div className="p-3 bg-muted/50 rounded-lg text-center"><p className="font-bold">{examDetail.questions?.length ?? 0}</p><p className="text-xs text-muted-foreground">Questions</p></div>
              </div>
              {examDetail.startTime && <p className="text-sm text-muted-foreground">Scheduled: {formatDate(examDetail.startTime)}</p>}
              <div className="space-y-2">
                <h3 className="font-semibold text-sm">Questions</h3>
                {(examDetail.questions ?? []).length === 0 && <p className="text-sm text-muted-foreground">No questions added yet.</p>}
                {(examDetail.questions ?? []).map((qe: any, i: number) => (
                  <div key={qe.id} className="border rounded-lg p-3">
                    <p className="text-sm font-medium">{i + 1}. {qe.question?.text}</p>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-xs">{qe.question?.type}</Badge>
                      <Badge variant="outline" className="text-xs">{qe.question?.difficulty}</Badge>
                      <span className="text-xs text-muted-foreground">{qe.marks} marks</span>
                    </div>
                    {qe.question?.options && (
                      <div className="mt-2 grid grid-cols-2 gap-1">
                        {Object.entries(qe.question.options as Record<string, string>).map(([k, v]) => (
                          <p key={k} className={`text-xs px-2 py-1 rounded ${k === qe.question?.correctAnswer ? 'bg-green-100 text-green-700' : 'bg-muted/50'}`}>
                            {k}: {v}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
