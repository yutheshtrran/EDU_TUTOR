'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get('/notifications');
      return data as any[];
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const unread = (notifications ?? []).filter((n) => n.status === 'UNREAD').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">{unread} unread notifications</p>
        </div>
        {unread > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllMutation.mutate()}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="divide-y">
              {(notifications ?? []).map((n: any) => (
                <div
                  key={n.id}
                  onClick={() => n.status === 'UNREAD' && markReadMutation.mutate(n.id)}
                  className={cn(
                    'flex items-start gap-4 p-4 cursor-pointer hover:bg-muted/30 transition-colors',
                    n.status === 'UNREAD' && 'bg-blue-50/50 dark:bg-blue-950/20',
                  )}
                >
                  <div className={cn('mt-0.5 rounded-full p-2', n.status === 'UNREAD' ? 'bg-blue-100 text-blue-600' : 'bg-muted text-muted-foreground')}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn('text-sm', n.status === 'UNREAD' ? 'font-semibold' : 'font-medium')}>{n.title}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        {n.status === 'UNREAD' && <span className="h-2 w-2 rounded-full bg-blue-500" />}
                        <span className="text-xs text-muted-foreground">{formatDate(n.createdAt)}</span>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                    <Badge variant="outline" className="mt-1 text-xs">{n.channel}</Badge>
                  </div>
                </div>
              ))}
              {(notifications ?? []).length === 0 && (
                <div className="text-center py-16 text-muted-foreground">
                  <Bell className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="text-lg font-medium">All caught up!</p>
                  <p className="text-sm">No notifications at the moment</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
