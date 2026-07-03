'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { School, Users, BookOpen, Plus, Pencil, Trash2, Loader2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils';

const batchSchema = z.object({
  name: z.string().min(1, 'Required'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isActive: z.boolean().optional().default(true),
});

type BatchForm = z.infer<typeof batchSchema>;

export default function BatchesPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editBatch, setEditBatch] = useState<any>(null);
  const [manageBatch, setManageBatch] = useState<any>(null);
  const [studentId, setStudentId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const qc = useQueryClient();

  const { data: batches, isLoading } = useQuery({
    queryKey: ['batches'],
    queryFn: async () => {
      const { data } = await api.get('/batches');
      return data as any[];
    },
  });

  const { data: students } = useQuery({
    queryKey: ['students-list'],
    queryFn: async () => {
      const { data } = await api.get('/students', { params: { limit: 100 } });
      return data.data as any[];
    },
  });

  const { data: teachers } = useQuery({
    queryKey: ['teachers-list'],
    queryFn: async () => {
      const { data } = await api.get('/teachers', { params: { limit: 100 } });
      return data.data as any[];
    },
  });

  const form = useForm<BatchForm>({ resolver: zodResolver(batchSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: BatchForm) => api.post('/batches', dto),
    onSuccess: () => {
      toast.success('Batch created');
      setCreateOpen(false);
      form.reset();
      qc.invalidateQueries({ queryKey: ['batches'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to create batch'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: BatchForm }) => api.patch(`/batches/${id}`, dto),
    onSuccess: () => {
      toast.success('Batch updated');
      setEditBatch(null);
      qc.invalidateQueries({ queryKey: ['batches'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to update batch'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/batches/${id}`),
    onSuccess: () => {
      toast.success('Batch deleted');
      qc.invalidateQueries({ queryKey: ['batches'] });
    },
    onError: () => toast.error('Failed to delete batch'),
  });

  const addStudentMutation = useMutation({
    mutationFn: ({ batchId, sId }: { batchId: string; sId: string }) => api.post(`/batches/${batchId}/students/${sId}`),
    onSuccess: () => {
      toast.success('Student added to batch');
      setStudentId('');
      qc.invalidateQueries({ queryKey: ['batches'] });
    },
    onError: () => toast.error('Failed to add student'),
  });

  const addTeacherMutation = useMutation({
    mutationFn: ({ batchId, tId }: { batchId: string; tId: string }) => api.post(`/batches/${batchId}/teachers/${tId}`),
    onSuccess: () => {
      toast.success('Teacher added to batch');
      setTeacherId('');
      qc.invalidateQueries({ queryKey: ['batches'] });
    },
    onError: () => toast.error('Failed to add teacher'),
  });

  function openEdit(b: any) {
    setEditBatch(b);
    form.setValue('name', b.name);
    form.setValue('startDate', b.startDate ? b.startDate.slice(0, 10) : '');
    form.setValue('endDate', b.endDate ? b.endDate.slice(0, 10) : '');
    form.setValue('isActive', b.isActive);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Batches</h1>
          <p className="text-muted-foreground">Manage student batches and groups</p>
        </div>
        <Button onClick={() => { form.reset({ isActive: true }); setCreateOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> New Batch
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(batches ?? []).map((b: any) => (
            <Card key={b.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{b.name}</CardTitle>
                  <Badge variant={b.isActive ? 'success' : 'secondary'}>{b.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
              </CardHeader>
              <CardContent className="pb-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-lg font-bold">{b._count?.students ?? 0}</p>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1"><Users className="h-3 w-3" /> Students</p>
                  </div>
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-lg font-bold">{b._count?.teachers ?? 0}</p>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1"><School className="h-3 w-3" /> Teachers</p>
                  </div>
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-lg font-bold">{b._count?.courses ?? 0}</p>
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1"><BookOpen className="h-3 w-3" /> Courses</p>
                  </div>
                </div>
                {(b.startDate || b.endDate) && (
                  <p className="text-xs text-muted-foreground mt-3">
                    {b.startDate && formatDate(b.startDate)}{b.startDate && b.endDate && ' — '}{b.endDate && formatDate(b.endDate)}
                  </p>
                )}
              </CardContent>
              <CardFooter className="gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setManageBatch(b)}>
                  <UserPlus className="h-3.5 w-3.5 mr-1" /> Manage
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(b)}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => { if (confirm(`Delete batch "${b.name}"?`)) deleteMutation.mutate(b.id); }}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && (batches ?? []).length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <School className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No batches yet</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New Batch</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="space-y-1">
              <Label>Batch Name *</Label>
              <Input {...form.register('name')} placeholder="e.g. Batch 2025-A" />
              {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Start Date</Label>
                <Input type="date" {...form.register('startDate')} />
              </div>
              <div className="space-y-1">
                <Label>End Date</Label>
                <Input type="date" {...form.register('endDate')} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isActive" {...form.register('isActive')} className="h-4 w-4" defaultChecked />
              <Label htmlFor="isActive">Active</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Batch
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editBatch} onOpenChange={(o) => !o && setEditBatch(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit Batch</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => updateMutation.mutate({ id: editBatch.id, dto: d }))} className="space-y-4">
            <div className="space-y-1">
              <Label>Batch Name *</Label>
              <Input {...form.register('name')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Start Date</Label>
                <Input type="date" {...form.register('startDate')} />
              </div>
              <div className="space-y-1">
                <Label>End Date</Label>
                <Input type="date" {...form.register('endDate')} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isActiveEdit" {...form.register('isActive')} className="h-4 w-4" />
              <Label htmlFor="isActiveEdit">Active</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditBatch(null)}>Cancel</Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Members Dialog */}
      <Dialog open={!!manageBatch} onOpenChange={(o) => !o && setManageBatch(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Manage Batch: {manageBatch?.name}</DialogTitle></DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Add Student</Label>
              <div className="flex gap-2">
                <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="flex-1 h-9 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Select student...</option>
                  {(students ?? []).map((s: any) => (
                    <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>
                  ))}
                </select>
                <Button size="sm" disabled={!studentId || addStudentMutation.isPending} onClick={() => addStudentMutation.mutate({ batchId: manageBatch.id, sId: studentId })}>
                  {addStudentMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Add Teacher</Label>
              <div className="flex gap-2">
                <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="flex-1 h-9 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Select teacher...</option>
                  {(teachers ?? []).map((t: any) => (
                    <option key={t.id} value={t.id}>{t.firstName} {t.lastName} ({t.teacherId})</option>
                  ))}
                </select>
                <Button size="sm" disabled={!teacherId || addTeacherMutation.isPending} onClick={() => addTeacherMutation.mutate({ batchId: manageBatch.id, tId: teacherId })}>
                  {addTeacherMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
