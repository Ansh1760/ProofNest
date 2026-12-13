import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Check, AlarmClock, Trash2, Plus } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, getDaysRemaining } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';

export function RemindersPage() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['reminders'],
    queryFn: async () => (await api.get('/reminders')).data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/reminders', payload),
    onSuccess: () => {
      setTitle('');
      setDueDate('');
      addToast('Reminder created.', 'success');
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const completeMutation = useMutation({
    mutationFn: (id) => api.post(`/reminders/${id}/complete`),
    onSuccess: () => {
      addToast('Reminder completed.', 'success');
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const snoozeMutation = useMutation({
    mutationFn: (id) => api.post(`/reminders/${id}/snooze`, { days: 3 }),
    onSuccess: () => {
      addToast('Snoozed for 3 days.', 'info');
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/reminders/${id}`),
    onSuccess: () => {
      addToast('Reminder deleted.', 'success');
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const reminders = data?.reminders || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Reminders
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Automatic deadline alerts from your records plus custom reminders.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({ title, dueDate, reminderType: 'custom' });
        }}
        className="pn-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Reminder Title
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Follow up on warranty ticket"
            className="pn-input text-[13px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Due Date
          </label>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="pn-input text-[13px]"
          />
        </div>
        <button type="submit" disabled={createMutation.isPending} className="pn-btn-primary text-[13px]">
          <Plus className="h-4 w-4" />
          Add Reminder
        </button>
      </form>

      {isLoading ? (
        <div className="pn-card p-8 text-center text-xs text-zinc-500">Loading reminders...</div>
      ) : reminders.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No reminders yet"
          description="Reminders are automatically generated when you add warranty or rental dates, or you can create one above."
        />
      ) : (
        <div className="space-y-2.5">
          {reminders.map((rem) => {
            const days = getDaysRemaining(rem.dueDate);
            return (
              <div
                key={rem._id}
                className="pn-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{rem.title}</h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium capitalize border ${
                        rem.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/50'
                          : rem.status === 'snoozed'
                            ? 'bg-amber-50 text-amber-800 border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/50'
                            : 'bg-indigo-50 text-[#5E6AD2] border-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900/50'
                      }`}
                    >
                      {rem.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Due: {formatDate(rem.dueDate)}{' '}
                    {days !== null && rem.status === 'active'
                      ? `(${days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`})`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {rem.status !== 'completed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => completeMutation.mutate(rem._id)}
                        className="pn-btn-secondary py-1 px-2.5 text-xs min-h-[32px]"
                      >
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Complete
                      </button>
                      <button
                        type="button"
                        onClick={() => snoozeMutation.mutate(rem._id)}
                        className="pn-btn-secondary py-1 px-2.5 text-xs min-h-[32px]"
                      >
                        <AlarmClock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        Snooze 3d
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(rem._id)}
                    className="rounded-[8px] border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 min-h-[32px]"
                    title="Delete reminder"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
