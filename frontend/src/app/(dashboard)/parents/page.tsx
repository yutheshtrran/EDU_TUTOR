'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Users, Plus, Pencil, Trash2, Loader2, Phone, Search } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { getInitials } from '@/lib/utils';

const createSchema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
  phone: z.string().optional(),
  address: z.string().optional(),
});

const editSchema = createSchema.omit({ email: true, password: true });

type CreateForm = z.infer<typeof createSchema>;
type EditForm = z.infer<typeof editSchema>;

export default function ParentsPage() {
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editParent, setEditParent] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['parents', search],
    queryFn: async () => {
      const { data } = await api.get('/parents', { params: { limit: 50 } });
      return data;
    },
  });

  const createForm = useForm<CreateForm>({ resolver: zodResolver(createSchema) });
  const editForm = useForm<EditForm>({ resolver: zodResolver(editSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: CreateForm) => api.post('/parents', dto),
    onSuccess: () => {
      toast.success('Parent created');
      setCreateOpen(false);
      createForm.reset();
      qc.invalidateQueries({ queryKey: ['parents'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to create parent'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: EditForm }) => api.patch(`/parents/${id}`, dto),
    onSuccess: () => {
      toast.success('Parent updated');
      setEditParent(null);
      qc.invalidateQueries({ queryKey: ['parents'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to update parent'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/parents/${id}`),
    onSuccess: () => {
      toast.success('Parent deleted');
      qc.invalidateQueries({ queryKey: ['parents'] });
    },
    onError: () => toast.error('Failed to delete parent'),
  });

  const filtered = (data?.data ?? []).filter((p: any) =>
    !search || `${p.firstName} ${p.lastName} ${p.user?.email}`.toLowerCase().includes(search.toLowerCase()),
  );

  function openEdit(p: any) {
    setEditParent(p);
    editForm.setValue('firstName', p.firstName);
    editForm.setValue('lastName', p.lastName);
    editForm.setValue('phone', p.phone ?? '');
    editForm.setValue('address', p.address ?? '');
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Parents</h1>
          <p className="text-muted-foreground">Manage parent accounts and links</p>
        </div>
        <Button onClick={() => { createForm.reset(); setCreateOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Add Parent
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search parents..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p: any) => (
            <Card key={p.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>{getInitials(`${p.firstName} ${p.lastName}`)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold">{p.firstName} {p.lastName}</h3>
                    <p className="text-sm text-muted-foreground">{p.user?.email}</p>
                    {p.phone && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Phone className="h-3 w-3" />{p.phone}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {p.children?.length ?? 0} child{(p.children?.length ?? 0) !== 1 ? 'ren' : ''} linked
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => { if (confirm(`Delete ${p.firstName} ${p.lastName}?`)) deleteMutation.mutate(p.id); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {(p.children ?? []).length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs text-muted-foreground mb-1">Children:</p>
                    {p.children.map((c: any) => (
                      <span key={c.id} className="text-xs bg-muted rounded px-2 py-0.5 mr-1">
                        {c.student?.firstName} {c.student?.lastName}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No parents yet</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Parent</DialogTitle></DialogHeader>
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
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input {...createForm.register('phone')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Parent
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editParent} onOpenChange={(o) => !o && setEditParent(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit Parent</DialogTitle></DialogHeader>
          <form onSubmit={editForm.handleSubmit((d) => updateMutation.mutate({ id: editParent.id, dto: d }))} className="space-y-4">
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
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input {...editForm.register('phone')} />
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input {...editForm.register('address')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditParent(null)}>Cancel</Button>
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
