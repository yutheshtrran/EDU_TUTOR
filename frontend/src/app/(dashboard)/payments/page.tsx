'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CreditCard, CheckCircle, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAuthStore } from '@/store/auth.store';
import { formatCurrency, formatDate, getStatusColor } from '@/lib/utils';

const invoiceSchema = z.object({
  studentId: z.string().min(1, 'Required'),
  type: z.string().min(1, 'Required'),
  amount: z.coerce.number().min(1),
  dueDate: z.string().optional(),
  description: z.string().optional(),
  month: z.coerce.number().optional(),
  year: z.coerce.number().optional(),
});

type InvoiceForm = z.infer<typeof invoiceSchema>;

const PAYMENT_TYPES = ['MONTHLY_FEE', 'EXAM_FEE', 'ADMISSION_FEE', 'LIBRARY_FEE', 'LAB_FEE', 'OTHER'];

export default function PaymentsPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const [createOpen, setCreateOpen] = useState(false);
  const qc = useQueryClient();

  const { data: payments, isLoading } = useQuery({
    queryKey: ['payments', user?.student?.id],
    queryFn: async () => {
      const params = isAdmin ? {} : { studentId: user?.student?.id };
      const { data } = await api.get('/payments', { params });
      return data as any[];
    },
  });

  const { data: overview } = useQuery({
    queryKey: ['payments-overview'],
    queryFn: async () => {
      const { data } = await api.get('/payments/overview');
      return data;
    },
    enabled: isAdmin,
  });

  const { data: students } = useQuery({
    queryKey: ['students-list'],
    queryFn: async () => {
      const { data } = await api.get('/students', { params: { limit: 100 } });
      return data.data as any[];
    },
    enabled: isAdmin,
  });

  const form = useForm<InvoiceForm>({ resolver: zodResolver(invoiceSchema) });

  const createMutation = useMutation({
    mutationFn: (dto: InvoiceForm) => api.post('/payments', dto),
    onSuccess: () => {
      toast.success('Invoice created');
      setCreateOpen(false);
      form.reset();
      qc.invalidateQueries({ queryKey: ['payments'] });
      qc.invalidateQueries({ queryKey: ['payments-overview'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const markPaidMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/payments/${id}/pay`),
    onSuccess: () => {
      toast.success('Payment marked as paid');
      qc.invalidateQueries({ queryKey: ['payments'] });
      qc.invalidateQueries({ queryKey: ['payments-overview'] });
    },
    onError: () => toast.error('Failed to update payment'),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-muted-foreground">Track fees and payment records</p>
        </div>
        {isAdmin && (
          <Button onClick={() => { form.reset(); setCreateOpen(true); }}>
            <Plus className="h-4 w-4 mr-1" /> Create Invoice
          </Button>
        )}
      </div>

      {isAdmin && overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-green-600">{formatCurrency(overview.totalRevenue)}</p><p className="text-xs text-muted-foreground">Total Revenue</p></CardContent></Card>
          <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-blue-600">{formatCurrency(overview.paidRevenue)}</p><p className="text-xs text-muted-foreground">Collected</p></CardContent></Card>
          <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-yellow-600">{overview.pendingCount}</p><p className="text-xs text-muted-foreground">Pending</p></CardContent></Card>
          <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-red-600">{overview.overdueCount}</p><p className="text-xs text-muted-foreground">Overdue</p></CardContent></Card>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Payment Records</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Invoice</th>
                    {isAdmin && <th className="text-left py-3 px-4 font-medium text-muted-foreground">Student</th>}
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Type</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Amount</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Due Date</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                    {isAdmin && <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(payments ?? []).map((p: any) => (
                    <tr key={p.id} className="hover:bg-muted/30">
                      <td className="py-3 px-4 font-mono text-xs">{p.invoiceNo}</td>
                      {isAdmin && <td className="py-3 px-4">{p.student?.firstName} {p.student?.lastName}</td>}
                      <td className="py-3 px-4 capitalize">{p.type.replace(/_/g, ' ')}</td>
                      <td className="py-3 px-4 font-medium">{formatCurrency(p.amount)}</td>
                      <td className="py-3 px-4 text-muted-foreground">{p.dueDate ? formatDate(p.dueDate) : '—'}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusColor(p.status)}`}>{p.status}</span>
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right">
                          {p.status !== 'PAID' && (
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => markPaidMutation.mutate(p.id)} disabled={markPaidMutation.isPending}>
                              <CheckCircle className="h-3 w-3 mr-1" /> Mark Paid
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {(payments ?? []).length === 0 && (
                <div className="text-center py-12 text-muted-foreground"><CreditCard className="h-8 w-8 mx-auto mb-2 opacity-30" /><p>No payment records found</p></div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Invoice Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Invoice</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="space-y-1">
              <Label>Student *</Label>
              <select {...form.register('studentId')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Select student</option>
                {(students ?? []).map((s: any) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}
              </select>
              {form.formState.errors.studentId && <p className="text-xs text-destructive">{form.formState.errors.studentId.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Type *</Label>
                <select {...form.register('type')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Select type</option>
                  {PAYMENT_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Amount *</Label>
                <Input type="number" step="0.01" {...form.register('amount')} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Month</Label>
                <Input type="number" min={1} max={12} placeholder="1-12" {...form.register('month')} />
              </div>
              <div className="space-y-1">
                <Label>Year</Label>
                <Input type="number" placeholder={new Date().getFullYear().toString()} {...form.register('year')} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Due Date</Label>
              <Input type="date" {...form.register('dueDate')} />
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Input {...form.register('description')} placeholder="e.g. Monthly tuition fee" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Invoice
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
