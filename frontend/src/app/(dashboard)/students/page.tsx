'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Pencil, Trash2, Eye, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDate, getInitials } from '@/lib/utils';

const createSchema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
  phone: z.string().optional(),
  gender: z.string().optional(),
  address: z.string().optional(),
  dateOfBirth: z.string().optional(),
});

const editSchema = createSchema.omit({ email: true, password: true });

type CreateForm = z.infer<typeof createSchema>;
type EditForm = z.infer<typeof editSchema>;

export default function StudentsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<any>(null);
  const [viewStudent, setViewStudent] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['students', search, page],
    queryFn: async () => {
      const { data } = await api.get('/students', { params: { search, page, limit: 10 } });
      return data;
    },
  });

  const createForm = useForm<CreateForm>({ resolver: zodResolver(createSchema) });
  const editForm = useForm<EditForm>({ resolver: zodResolver(editSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: CreateForm) => api.post('/students', dto),
    onSuccess: () => {
      toast.success('Student created');
      setCreateOpen(false);
      createForm.reset();
      qc.invalidateQueries({ queryKey: ['students'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to create student'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: EditForm }) => api.patch(`/students/${id}`, dto),
    onSuccess: () => {
      toast.success('Student updated');
      setEditStudent(null);
      qc.invalidateQueries({ queryKey: ['students'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to update student'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/students/${id}`),
    onSuccess: () => {
      toast.success('Student deleted');
      qc.invalidateQueries({ queryKey: ['students'] });
    },
    onError: () => toast.error('Failed to delete student'),
  });

  function openEdit(s: any) {
    setEditStudent(s);
    editForm.setValue('firstName', s.firstName);
    editForm.setValue('lastName', s.lastName);
    editForm.setValue('phone', s.phone ?? '');
    editForm.setValue('gender', s.gender ?? '');
    editForm.setValue('address', s.address ?? '');
    editForm.setValue('dateOfBirth', s.dateOfBirth ? s.dateOfBirth.slice(0, 10) : '');
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="text-muted-foreground">Manage student records and enrollment</p>
        </div>
        <Button onClick={() => { createForm.reset(); setCreateOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Add Student
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search students..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
            </div>
            <Badge variant="secondary">{data?.total ?? 0} students</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Student</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">ID</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Email</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Gender</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Joined</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(data?.data ?? []).map((s: any) => (
                    <tr key={s.id} className="hover:bg-muted/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">{getInitials(`${s.firstName} ${s.lastName}`)}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{s.firstName} {s.lastName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">{s.studentId}</td>
                      <td className="py-3 px-4 text-muted-foreground">{s.user?.email}</td>
                      <td className="py-3 px-4">{s.gender ?? '—'}</td>
                      <td className="py-3 px-4 text-muted-foreground">{formatDate(s.admissionDate)}</td>
                      <td className="py-3 px-4">
                        <Badge variant={s.user?.isActive ? 'success' : 'destructive'}>{s.user?.isActive ? 'Active' : 'Inactive'}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewStudent(s)}><Eye className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => { if (confirm(`Delete ${s.firstName} ${s.lastName}?`)) deleteMutation.mutate(s.id); }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(data?.data ?? []).length === 0 && <div className="text-center py-12 text-muted-foreground">No students found.</div>}
            </div>
          )}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Page {data.page} of {data.totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page === data.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Student</DialogTitle></DialogHeader>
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
                {createForm.formState.errors.lastName && <p className="text-xs text-destructive">{createForm.formState.errors.lastName.message}</p>}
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
                <Label>Phone</Label>
                <Input {...createForm.register('phone')} />
              </div>
              <div className="space-y-1">
                <Label>Gender</Label>
                <select {...createForm.register('gender')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">Select</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Date of Birth</Label>
              <Input type="date" {...createForm.register('dateOfBirth')} />
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input {...createForm.register('address')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Student
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editStudent} onOpenChange={(o) => !o && setEditStudent(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Student</DialogTitle></DialogHeader>
          <form onSubmit={editForm.handleSubmit((d) => updateMutation.mutate({ id: editStudent.id, dto: d }))} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>First Name *</Label>
                <Input {...editForm.register('firstName')} />
                {editForm.formState.errors.firstName && <p className="text-xs text-destructive">{editForm.formState.errors.firstName.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Last Name *</Label>
                <Input {...editForm.register('lastName')} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input {...editForm.register('phone')} />
              </div>
              <div className="space-y-1">
                <Label>Gender</Label>
                <select {...editForm.register('gender')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">Select</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Date of Birth</Label>
              <Input type="date" {...editForm.register('dateOfBirth')} />
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input {...editForm.register('address')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditStudent(null)}>Cancel</Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={!!viewStudent} onOpenChange={(o) => !o && setViewStudent(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Student Details</DialogTitle></DialogHeader>
          {viewStudent && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12"><AvatarFallback>{getInitials(`${viewStudent.firstName} ${viewStudent.lastName}`)}</AvatarFallback></Avatar>
                <div>
                  <p className="font-semibold text-base">{viewStudent.firstName} {viewStudent.lastName}</p>
                  <p className="text-muted-foreground font-mono text-xs">{viewStudent.studentId}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div><p className="text-muted-foreground text-xs">Email</p><p>{viewStudent.user?.email}</p></div>
                <div><p className="text-muted-foreground text-xs">Phone</p><p>{viewStudent.phone ?? '—'}</p></div>
                <div><p className="text-muted-foreground text-xs">Gender</p><p>{viewStudent.gender ?? '—'}</p></div>
                <div><p className="text-muted-foreground text-xs">Status</p><Badge variant={viewStudent.user?.isActive ? 'success' : 'destructive'}>{viewStudent.user?.isActive ? 'Active' : 'Inactive'}</Badge></div>
                <div><p className="text-muted-foreground text-xs">Date of Birth</p><p>{viewStudent.dateOfBirth ? formatDate(viewStudent.dateOfBirth) : '—'}</p></div>
                <div><p className="text-muted-foreground text-xs">Admitted</p><p>{formatDate(viewStudent.admissionDate)}</p></div>
              </div>
              {viewStudent.address && <div><p className="text-muted-foreground text-xs">Address</p><p>{viewStudent.address}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
