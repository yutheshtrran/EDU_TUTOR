'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ClipboardList, Clock, Plus, Pencil, Trash2, Loader2, Calendar, Eye, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAuthStore } from '@/store/auth.store';
import { formatDate } from '@/lib/utils';

const assignSchema = z.object({
  title: z.string().min(1, 'Required'),
  description: z.string().optional(),
  dueDate: z.string().min(1, 'Required'),
  maxMarks: z.coerce.number().min(1),
  courseId: z.string().optional(),
  batchId: z.string().optional(),
  isPublished: z.boolean().optional().default(false),
});

type AssignForm = z.infer<typeof assignSchema>;

export default function AssignmentsPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const [createOpen, setCreateOpen] = useState(false);
  const [editAssignment, setEditAssignment] = useState<any>(null);
  const [viewSubmissions, setViewSubmissions] = useState<any>(null);
  const [submitFor, setSubmitFor] = useState<any>(null);
  const [gradeEntry, setGradeEntry] = useState<any>(null);
  const [submitText, setSubmitText] = useState('');
  const [gradeMarks, setGradeMarks] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['assignments'],
    queryFn: async () => {
      const { data } = await api.get('/assignments');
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

  const form = useForm<AssignForm>({ resolver: zodResolver(assignSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: AssignForm) => api.post('/assignments', dto),
    onSuccess: () => {
      toast.success('Assignment created');
      setCreateOpen(false);
      form.reset();
      qc.invalidateQueries({ queryKey: ['assignments'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: AssignForm }) => api.patch(`/assignments/${id}`, dto),
    onSuccess: () => {
      toast.success('Assignment updated');
      setEditAssignment(null);
      qc.invalidateQueries({ queryKey: ['assignments'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const submitMutation = useMutation({
    mutationFn: ({ id, studentId }: { id: string; studentId: string }) =>
      api.post(`/assignments/${id}/submit`, { content: submitText, studentId }),
    onSuccess: () => {
      toast.success('Assignment submitted');
      setSubmitFor(null);
      setSubmitText('');
      qc.invalidateQueries({ queryKey: ['assignments'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const gradeMutation = useMutation({
    mutationFn: ({ subId }: { subId: string }) =>
      api.patch(`/assignments/submissions/${subId}/grade`, { marksObtained: Number(gradeMarks), feedback: gradeFeedback }),
    onSuccess: () => {
      toast.success('Graded successfully');
      setGradeEntry(null);
      setGradeMarks('');
      setGradeFeedback('');
      qc.invalidateQueries({ queryKey: ['assignment-detail', viewSubmissions?.id] });
    },
    onError: () => toast.error('Failed to grade'),
  });

  const { data: submissionsData } = useQuery({
    queryKey: ['assignment-detail', viewSubmissions?.id],
    queryFn: async () => {
      const { data } = await api.get(`/assignments/${viewSubmissions.id}`);
      return data;
    },
    enabled: !!viewSubmissions,
  });

  function openEdit(a: any) {
    setEditAssignment(a);
    form.setValue('title', a.title);
    form.setValue('description', a.description ?? '');
    form.setValue('dueDate', a.dueDate ? a.dueDate.slice(0, 10) : '');
    form.setValue('maxMarks', a.maxMarks);
    form.setValue('courseId', a.courseId ?? '');
    form.setValue('batchId', a.batchId ?? '');
    form.setValue('isPublished', a.isPublished);
  }

  const FormFields = () => (
    <>
      <div className="space-y-1">
        <Label>Title *</Label>
        <Input {...form.register('title')} />
        {form.formState.errors.title && <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>}
      </div>
      <div className="space-y-1">
        <Label>Description</Label>
        <Textarea {...form.register('description')} rows={3} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Due Date *</Label>
          <Input type="date" {...form.register('dueDate')} />
        </div>
        <div className="space-y-1">
          <Label>Max Marks *</Label>
          <Input type="number" {...form.register('maxMarks')} />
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
      <div className="flex items-center gap-2">
        <input type="checkbox" id="isPublished" {...form.register('isPublished')} className="h-4 w-4" />
        <Label htmlFor="isPublished">Publish immediately</Label>
      </div>
    </>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Assignments</h1>
          <p className="text-muted-foreground">Manage and submit assignments</p>
        </div>
        {(isAdmin || isTeacher) && (
          <Button onClick={() => { form.reset({ maxMarks: 100 }); setCreateOpen(true); }}>
            <Plus className="h-4 w-4 mr-1" /> New Assignment
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="space-y-4">
          {(data ?? []).map((a: any) => {
            const isPastDue = new Date(a.dueDate) < new Date();
            return (
              <Card key={a.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="rounded-lg bg-purple-100 p-2.5 text-purple-600 shrink-0"><ClipboardList className="h-5 w-5" /></div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold">{a.title}</h3>
                          <Badge variant={a.isPublished ? 'success' : 'secondary'}>{a.isPublished ? 'Active' : 'Draft'}</Badge>
                          {isPastDue && <Badge variant="destructive">Past Due</Badge>}
                        </div>
                        {a.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{a.description}</p>}
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Due: {formatDate(a.dueDate)}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />Max: {a.maxMarks} marks</span>
                          {(isAdmin || isTeacher) && <span>{a._count?.submissions ?? 0} submissions</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isStudent && (
                        <Button size="sm" variant="outline" onClick={() => setSubmitFor(a)}>Submit</Button>
                      )}
                      {(isAdmin || isTeacher) && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => setViewSubmissions(a)}><Eye className="h-3.5 w-3.5 mr-1" />Submissions</Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(a)}><Pencil className="h-3.5 w-3.5" /></Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!isLoading && (data ?? []).length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No assignments yet</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>New Assignment</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <FormFields />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editAssignment} onOpenChange={(o) => !o && setEditAssignment(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Assignment</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => updateMutation.mutate({ id: editAssignment.id, dto: d }))} className="space-y-4">
            <FormFields />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditAssignment(null)}>Cancel</Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Student Submit Dialog */}
      <Dialog open={!!submitFor} onOpenChange={(o) => !o && setSubmitFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Submit: {submitFor?.title}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Label>Your Answer / Work</Label>
            <Textarea value={submitText} onChange={(e) => setSubmitText(e.target.value)} rows={5} placeholder="Write your answer or paste a link to your work..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitFor(null)}>Cancel</Button>
            <Button onClick={() => submitMutation.mutate({ id: submitFor.id, studentId: user?.student?.id ?? '' })} disabled={submitMutation.isPending || !submitText.trim()}>
              {submitMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submissions Dialog */}
      <Dialog open={!!viewSubmissions} onOpenChange={(o) => !o && setViewSubmissions(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Submissions: {viewSubmissions?.title}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {(submissionsData?.submissions ?? []).length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No submissions yet.</p>}
            {(submissionsData?.submissions ?? []).map((sub: any) => (
              <div key={sub.id} className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">{sub.student?.firstName} {sub.student?.lastName}</p>
                  <Badge variant={sub.status === 'GRADED' ? 'success' : 'secondary'}>{sub.status}</Badge>
                </div>
                {sub.content && <p className="text-sm text-muted-foreground line-clamp-2">{sub.content}</p>}
                {sub.status === 'GRADED' ? (
                  <p className="text-sm font-medium text-green-600">{sub.marksObtained} / {viewSubmissions.maxMarks} marks</p>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => { setGradeEntry(sub); setGradeMarks(''); setGradeFeedback(''); }}>
                    <CheckCircle className="h-3.5 w-3.5 mr-1" /> Grade
                  </Button>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Grade Dialog */}
      <Dialog open={!!gradeEntry} onOpenChange={(o) => !o && setGradeEntry(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Grade Submission</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Marks Obtained (max: {viewSubmissions?.maxMarks})</Label>
              <Input type="number" value={gradeMarks} onChange={(e) => setGradeMarks(e.target.value)} max={viewSubmissions?.maxMarks} />
            </div>
            <div className="space-y-1">
              <Label>Feedback</Label>
              <Textarea value={gradeFeedback} onChange={(e) => setGradeFeedback(e.target.value)} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGradeEntry(null)}>Cancel</Button>
            <Button onClick={() => gradeMutation.mutate({ subId: gradeEntry.id })} disabled={gradeMutation.isPending || !gradeMarks}>
              {gradeMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Save Grade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
