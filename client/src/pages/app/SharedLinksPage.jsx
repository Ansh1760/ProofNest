import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Share2, Ban } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';

export function SharedLinksPage() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['shares'],
    queryFn: async () => (await api.get('/shares')).data,
  });

  const revokeMutation = useMutation({
    mutationFn: (id) => api.post(`/shares/${id}/revoke`),
    onSuccess: () => {
      addToast('Share link revoked.', 'success');
      queryClient.invalidateQueries({ queryKey: ['shares'] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const links = data?.links || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Shared Links
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Manage active and revoked read-only document share links. Create new links from any record vault.
        </p>
      </div>

      {isLoading ? (
        <div className="pn-card p-8 text-center text-xs text-zinc-500">Loading shared links...</div>
      ) : links.length === 0 ? (
        <EmptyState
          icon={Share2}
          title="No shared links created"
          description="Open any record vault and click Share on a document to create an expiring, password-optional link."
        />
      ) : (
        <div className="space-y-2.5">
          {links.map((l) => {
            const expired = new Date(l.expiresAt) < new Date();
            return (
              <div
                key={l._id}
                className="pn-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{l.title}</h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                        l.isRevoked
                          ? 'bg-red-50 text-red-700 border-red-200/70 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/50'
                          : expired
                            ? 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/50'
                      }`}
                    >
                      {l.isRevoked ? 'Revoked' : expired ? 'Expired' : 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Type: {l.resourceType} • Expires: {formatDate(l.expiresAt)} • Downloads:{' '}
                    {l.downloadCount}
                    {l.maxDownloads ? `/${l.maxDownloads}` : ''} • Views:{' '}
                    {l.accessHistory?.length || 0}
                  </p>
                </div>

                {!l.isRevoked && !expired && (
                  <button
                    type="button"
                    onClick={() => revokeMutation.mutate(l._id)}
                    className="rounded-[8px] border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Revoke Link
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
