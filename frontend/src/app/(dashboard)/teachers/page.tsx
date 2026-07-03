'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Users, Search, Plus, Pencil, Trash2, Loader2, BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { getInitials } from '@/lib/utils';

const createSchema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
  qualification: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  bio: z.string().optional(),
});

const editSchema = createSchema.omit({ email: true, password: true });

type CreateForm = z.infer<typeof createSchema>;
type EditForm = z.infer<typeof editSchema>;

export default function TeachersPage() {
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editTeacher, setEditTeacher] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['teachers', search],
    queryFn: async () => {
      const { data } = await api.get('/teachers', { params: { search, limit: 20 } });
      return data;
    },
  });

  const createForm = useForm<CreateForm>({ resolver: zodResolver(createSchema) });
  const editForm = useForm<EditForm>({ resolver: zodResolver(editSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: CreateForm) => api.post('/teachers', dto),
    onSuccess: () => {
      toast.success('Teacher created');
      setCreateOpen(false);
      createForm.reset();
      qc.invalidateQueries({ queryKey: ['teachers'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to create teacher'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: EditForm }) => api.patch(`/teachers/${id}`, dto),
    onSuccess: () => {
      toast.success('Teacher updated');
      setEditTeacher(null);
      qc.invalidateQueries({ queryKey: ['teachers'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to update teacher'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/teachers/${id}`),
    onSuccess: () => {
      toast.success('Teacher deleted');
      qc.invalidateQueries({ queryKey: ['teachers'] });
    },
    onError: () => toast.error('Failed to delete teacher'),
  });

  function openEdit(t: any) {
    setEditTeacher(t);
    editForm.setValue('firstName', t.firstName);
    editForm.setValue('lastName', t.lastName);
    editForm.setValue('qualification', t.qualification ?? '');
    editForm.setValue('phone', t.phone ?? '');
    editForm.setValue('address', t.address ?? '');
    editForm.setValue('bio', t.bio ?? '');
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Teachers</h1>
          <p className="text-muted-foreground">Manage teaching staff</p>
        </div>
        <Button onClick={() => { createForm.reset(); setCreateOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Add Teacher
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search teachers..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.data ?? []).map((t: any) => (
            <Card key={t.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>{getInitials(`${t.firstName} ${t.lastName}`)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold">{t.firstName} {t.lastName}</h3>
                    <p className="text-sm text-muted-foreground">{t.teacherId}</p>
                    {t.qualification && <p className="text-xs text-muted-foreground mt-1">{t.qualification}</p>}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant={t.user?.isActive ? 'success' : 'secondary'}>{t.user?.isActive ? 'Active' : 'Inactive'}</Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />{t.subjects?.length ?? 0} subjects
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(t)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => { if (confirm(`Delete ${t.firstName} ${t.lastName}?`)) deleteMutation.mutate(t.id); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {t.bio && <p className="text-sm text-muted-foreground mt-3 line-clamp-2">{t.bio}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && (data?.data ?? []).length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No teachers yet</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Teacher</DialogTitle></DialogHeader>
          <form onSubmit={createForm.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>First Name *</Label>
                <Input {...createForm.register('firstName')} />
                {createForm.formState.errors.firstName && <p className="text-xs text-destructive">{createForm.formState.errors.firstName.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Last Name *</Label>
                <Input {...createForm.register('lastName')} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Email *</Label>
              <Input type="email" {...createForm.register('email')} />
              {createForm.formState.errors.email && <p className="text-xs text-destructive">{createForm.formState.errors.email.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Password *</Label>
              <Input type="password" {...createForm.register('password')} />
              {createForm.formState.errors.password && <p className="text-xs text-destructive">{createForm.formState.errors.password.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Qualification</Label>
                <Input {...createForm.register('qualification')} />
              </div>
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input {...createForm.register('phone')} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Bio</Label>
              <Textarea {...createForm.register('bio')} rows={3} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Teacher
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editTeacher} onOpenChange={(o) => !o && setEditTeacher(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Teacher</DialogTitle></DialogHeader>
          <form onSubmit={editForm.handleSubmit((d) => updateMutation.mutate({ id: editTeacher.id, dto: d }))} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>First Name *</Label>
                <Input {...editForm.register('firstName')} />
              </div>
              <div className="space-y-1">
                <Label>Last Name *</Label>
                <Input {...editForm.register('lastName')} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Qualification</Label>
                <Input {...editForm.register('qualification')} />
              </div>
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input {...editForm.register('phone')} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Bio</Label>
              <Textarea {...editForm.register('bio')} rows={3} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditTeacher(null)}>Cancel</Button>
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
