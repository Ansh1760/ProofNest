import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data,
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-badge'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-badge'] });
    },
  });

  const notifications = data?.notifications || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Notifications
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            In-app deadline alerts and system updates.
          </p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={() => markAllMutation.mutate()}
            className="pn-btn-secondary text-xs"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="pn-card p-8 text-center text-xs text-zinc-500">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications appear here when warranty, rent, or repair deadlines approach."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`pn-card p-4 flex items-start justify-between gap-3 ${
                !n.isRead ? 'border-l-4 border-l-[#5E6AD2]' : 'opacity-75'
              }`}
            >
              <div>
                <h2 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{n.title}</h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {n.message}
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">{formatDate(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markReadMutation.mutate(n._id)}
                  className="text-xs font-medium text-[#5E6AD2] hover:underline shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
