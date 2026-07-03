'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle, XCircle, Clock, AlertCircle, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/store/auth.store';
import { formatDate, getStatusColor } from '@/lib/utils';

const STATUS_OPTIONS = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as const;
type AttendanceStatus = typeof STATUS_OPTIONS[number];

const statusIcons: Record<string, React.ReactNode> = {
  PRESENT: <CheckCircle className="h-4 w-4 text-green-500" />,
  ABSENT: <XCircle className="h-4 w-4 text-red-500" />,
  LATE: <Clock className="h-4 w-4 text-orange-500" />,
  EXCUSED: <AlertCircle className="h-4 w-4 text-blue-500" />,
};

export default function AttendancePage() {
  const { user } = useAuthStore();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [markDate, setMarkDate] = useState(new Date().toISOString().slice(0, 10));
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  const qc = useQueryClient();

  const isAdmin = user?.role === 'SUPER_ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';
  const studentId = user?.student?.id;

  // Student: own attendance
  const { data: myAttendance, isLoading: loadingMine } = useQuery({
    queryKey: ['attendance', studentId, from, to],
    queryFn: async () => {
      const { data } = await api.get(`/attendance/student/${studentId}`, { params: { from, to } });
      return data;
    },
    enabled: !!studentId,
  });

  // Admin/Teacher: batch list for selector
  const { data: batches } = useQuery({
    queryKey: ['batches'],
    queryFn: async () => {
      const { data } = await api.get('/batches');
      return data as any[];
    },
    enabled: isAdmin || isTeacher,
  });

  // Admin/Teacher: students in selected batch
  const { data: batchDetail } = useQuery({
    queryKey: ['batch-detail', selectedBatch],
    queryFn: async () => {
      const { data } = await api.get(`/batches/${selectedBatch}`);
      return data;
    },
    enabled: !!(isAdmin || isTeacher) && !!selectedBatch,
  });

  const batchStudents = batchDetail?.students?.map((e: any) => e.student) ?? [];

  const markMutation = useMutation({
    mutationFn: () => {
      const payload = batchStudents.map((s: any) => ({
        studentId: s.id,
        status: records[s.id] ?? 'PRESENT',
      }));
      return api.post(`/attendance/batch/${selectedBatch}`, { date: markDate, records: payload });
    },
    onSuccess: () => {
      toast.success('Attendance saved');
      setRecords({});
      qc.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: () => toast.error('Failed to save attendance'),
  });

  // ----- STUDENT VIEW -----
  if (isStudent) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Attendance</h1>
          <p className="text-muted-foreground">Your attendance records</p>
        </div>

        {myAttendance && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold text-green-600">{myAttendance.percentage}%</p><p className="text-xs text-muted-foreground mt-1">Overall Rate</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold">{myAttendance.total}</p><p className="text-xs text-muted-foreground mt-1">Total Days</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold text-green-600">{myAttendance.present}</p><p className="text-xs text-muted-foreground mt-1">Present</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold text-red-600">{myAttendance.total - myAttendance.present}</p><p className="text-xs text-muted-foreground mt-1">Absent</p></CardContent></Card>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Attendance History</CardTitle>
            <div className="flex gap-3 mt-2">
              <div className="space-y-1"><label className="text-xs text-muted-foreground">From</label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40 h-8 text-sm" /></div>
              <div className="space-y-1"><label className="text-xs text-muted-foreground">To</label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40 h-8 text-sm" /></div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingMine ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div> : (
              <div className="space-y-2">
                {(myAttendance?.records ?? []).map((r: any) => (
                  <div key={r.id} className="flex items-center justify-between py-3 px-4 rounded-lg border hover:bg-muted/30">
                    <div className="flex items-center gap-3">
                      {statusIcons[r.status]}
                      <div>
                        <p className="text-sm font-medium">{formatDate(r.date)}</p>
                        {r.remarks && <p className="text-xs text-muted-foreground">{r.remarks}</p>}
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusColor(r.status)}`}>{r.status}</span>
                  </div>
                ))}
                {(myAttendance?.records ?? []).length === 0 && (
                  <div className="text-center py-8 text-muted-foreground"><Calendar className="h-8 w-8 mx-auto mb-2 opacity-30" /><p>No records found</p></div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // ----- ADMIN / TEACHER VIEW -----
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Attendance</h1>
        <p className="text-muted-foreground">Mark and manage batch attendance</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Mark Attendance</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1">
              <Label>Batch</Label>
              <select value={selectedBatch} onChange={(e) => { setSelectedBatch(e.target.value); setRecords({}); }} className="h-10 rounded-md border border-input bg-background px-3 text-sm min-w-[200px]">
                <option value="">Select batch...</option>
                {(batches ?? []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" value={markDate} onChange={(e) => setMarkDate(e.target.value)} className="w-44" />
            </div>
          </div>

          {selectedBatch && batchStudents.length > 0 && (
            <>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left py-2 px-4 font-medium">Student</th>
                      {STATUS_OPTIONS.map((s) => (
                        <th key={s} className="text-center py-2 px-2 font-medium text-xs">{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {batchStudents.map((s: any) => (
                      <tr key={s.id} className="hover:bg-muted/30">
                        <td className="py-2 px-4 font-medium">{s.firstName} {s.lastName} <span className="text-xs text-muted-foreground ml-1">{s.studentId}</span></td>
                        {STATUS_OPTIONS.map((status) => (
                          <td key={status} className="text-center py-2 px-2">
                            <input
                              type="radio"
                              name={`att-${s.id}`}
                              value={status}
                              checked={(records[s.id] ?? 'PRESENT') === status}
                              onChange={() => setRecords((r) => ({ ...r, [s.id]: status }))}
                              className="h-4 w-4 cursor-pointer"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button onClick={() => markMutation.mutate()} disabled={markMutation.isPending}>
                {markMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Send className="h-4 w-4 mr-1" />}
                Save Attendance
              </Button>
            </>
          )}

          {selectedBatch && batchStudents.length === 0 && (
            <p className="text-sm text-muted-foreground">No students enrolled in this batch.</p>
          )}
          {!selectedBatch && <p className="text-sm text-muted-foreground">Select a batch to mark attendance.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
