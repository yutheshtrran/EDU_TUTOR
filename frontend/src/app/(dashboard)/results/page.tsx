'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Award, TrendingUp, Loader2, Plus, Eye } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAuthStore } from '@/store/auth.store';
import { formatDate } from '@/lib/utils';

const gradeColor: Record<string, string> = {
  'A+': 'bg-green-100 text-green-700',
  'A': 'bg-green-100 text-green-700',
  'B': 'bg-blue-100 text-blue-700',
  'C': 'bg-yellow-100 text-yellow-700',
  'D': 'bg-orange-100 text-orange-700',
  'F': 'bg-red-100 text-red-700',
};

const resultSchema = z.object({
  studentId: z.string().min(1, 'Required'),
  examId: z.string().min(1, 'Required'),
  marksObtained: z.coerce.number().min(0),
  maxMarks: z.coerce.number().min(1),
  remarks: z.string().optional(),
});

type ResultForm = z.infer<typeof resultSchema>;

export default function ResultsPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const studentId = user?.student?.id;
  const [publishOpen, setPublishOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState('');
  const qc = useQueryClient();

  // Student: own results
  const { data: myResults, isLoading } = useQuery({
    queryKey: ['results', studentId],
    queryFn: async () => {
      const { data } = await api.get(`/results/student/${studentId}`);
      return data;
    },
    enabled: !!studentId,
  });

  // Admin/Teacher: results by exam
  const { data: examResults, isLoading: loadingExamResults } = useQuery({
    queryKey: ['results-exam', selectedExam],
    queryFn: async () => {
      const { data } = await api.get(`/results/exam/${selectedExam}`);
      return data as any[];
    },
    enabled: (isAdmin || isTeacher) && !!selectedExam,
  });

  const { data: exams } = useQuery({
    queryKey: ['exams'],
    queryFn: async () => {
      const { data } = await api.get('/exams');
      return data as any[];
    },
    enabled: isAdmin || isTeacher,
  });

  const { data: students } = useQuery({
    queryKey: ['students-list'],
    queryFn: async () => {
      const { data } = await api.get('/students', { params: { limit: 100 } });
      return data.data as any[];
    },
    enabled: isAdmin || isTeacher,
  });

  const form = useForm<ResultForm>({ resolver: zodResolver(resultSchema) });

  const publishMutation = useMutation({
    mutationFn: (dto: ResultForm) => api.post('/results', dto),
    onSuccess: () => {
      toast.success('Result published');
      setPublishOpen(false);
      form.reset();
      qc.invalidateQueries({ queryKey: ['results-exam'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  // ---- STUDENT VIEW ----
  if (isStudent) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Results</h1>
          <p className="text-muted-foreground">Your exam results and performance</p>
        </div>

        {myResults && (
          <div className="grid grid-cols-2 gap-4">
            <Card><CardContent className="p-6 text-center"><p className="text-4xl font-bold text-blue-600">{myResults.average}%</p><p className="text-sm text-muted-foreground mt-1">Average Score</p></CardContent></Card>
            <Card><CardContent className="p-6 text-center"><p className="text-4xl font-bold">{myResults.results?.length ?? 0}</p><p className="text-sm text-muted-foreground mt-1">Total Results</p></CardContent></Card>
          </div>
        )}

        <Card>
          <CardHeader><CardTitle className="text-base">Result History</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : (
              <div className="space-y-3">
                {(myResults?.results ?? []).map((result: any) => {
                  const pct = Math.round((result.marksObtained / result.maxMarks) * 100);
                  return (
                    <div key={result.id} className="flex items-center justify-between py-3 px-4 border rounded-lg hover:bg-muted/30">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg p-2 ${gradeColor[result.grade] ?? 'bg-gray-100 text-gray-700'}`}><Award className="h-4 w-4" /></div>
                        <div>
                          <p className="font-medium text-sm">{result.exam?.title ?? 'Exam'}</p>
                          <p className="text-xs text-muted-foreground">{result.exam?.type} • {formatDate(result.createdAt)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{result.marksObtained}/{result.maxMarks}</p>
                        <div className="flex items-center gap-2 justify-end mt-0.5">
                          <span className="text-xs text-muted-foreground">{pct}%</span>
                          <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${gradeColor[result.grade] ?? ''}`}>{result.grade}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {(myResults?.results ?? []).length === 0 && !isLoading && (
                  <div className="text-center py-8 text-muted-foreground"><TrendingUp className="h-8 w-8 mx-auto mb-2 opacity-30" /><p>No results published yet</p></div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---- ADMIN/TEACHER VIEW ----
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Results</h1>
          <p className="text-muted-foreground">View and publish exam results</p>
        </div>
        <Button onClick={() => { form.reset({ maxMarks: 100 }); setPublishOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Publish Result
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Results by Exam</CardTitle>
          <div className="mt-2">
            <select value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm min-w-[260px]">
              <option value="">Select exam to view results...</option>
              {(exams ?? []).map((e: any) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {loadingExamResults ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : selectedExam ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Rank</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Student</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Marks</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Grade</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">GPA</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(examResults ?? []).map((r: any) => (
                    <tr key={r.id} className="hover:bg-muted/30">
                      <td className="py-3 px-4 font-bold text-muted-foreground">#{r.rank}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium">{r.student?.firstName} {r.student?.lastName}</p>
                        <p className="text-xs text-muted-foreground">{r.student?.studentId}</p>
                      </td>
                      <td className="py-3 px-4">{r.marksObtained}/{r.maxMarks} <span className="text-xs text-muted-foreground">({Math.round((r.marksObtained / r.maxMarks) * 100)}%)</span></td>
                      <td className="py-3 px-4"><span className={`text-xs font-bold px-2 py-0.5 rounded ${gradeColor[r.grade] ?? ''}`}>{r.grade}</span></td>
                      <td className="py-3 px-4">{r.gpa?.toFixed(1)}</td>
                      <td className="py-3 px-4 text-muted-foreground text-xs">{formatDate(r.publishedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(examResults ?? []).length === 0 && <div className="text-center py-8 text-muted-foreground"><p>No results published for this exam yet.</p></div>}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground"><Award className="h-8 w-8 mx-auto mb-2 opacity-30" /><p>Select an exam to view results</p></div>
          )}
        </CardContent>
      </Card>

      {/* Publish Result Dialog */}
      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Publish Result</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => publishMutation.mutate(d))} className="space-y-4">
            <div className="space-y-1">
              <Label>Student *</Label>
              <select {...form.register('studentId')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Select student</option>
                {(students ?? []).map((s: any) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}
              </select>
              {form.formState.errors.studentId && <p className="text-xs text-destructive">{form.formState.errors.studentId.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Exam *</Label>
              <select {...form.register('examId')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Select exam</option>
                {(exams ?? []).map((e: any) => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>
              {form.formState.errors.examId && <p className="text-xs text-destructive">{form.formState.errors.examId.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Marks Obtained *</Label>
                <Input type="number" {...form.register('marksObtained')} />
              </div>
              <div className="space-y-1">
                <Label>Max Marks *</Label>
                <Input type="number" {...form.register('maxMarks')} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Remarks</Label>
              <Input {...form.register('remarks')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPublishOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={publishMutation.isPending}>
                {publishMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Publish
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
