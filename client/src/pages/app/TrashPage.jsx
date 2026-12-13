import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, RotateCcw } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { formatBytes, formatDate } from '../../utils/formatters';

export function TrashPage() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [confirmTarget, setConfirmTarget] = useState(null);

  const { data: recData } = useQuery({
    queryKey: ['trashed-records'],
    queryFn: async () => (await api.get('/records?trashed=true&limit=100')).data,
  });

  const { data: docData } = useQuery({
    queryKey: ['trashed-documents'],
    queryFn: async () => (await api.get('/documents?trashed=true&limit=100')).data,
  });

  const restoreRecord = useMutation({
    mutationFn: (id) => api.post(`/records/${id}/restore`),
    onSuccess: () => {
      addToast('Record restored.', 'success');
      queryClient.invalidateQueries({ queryKey: ['trashed-records'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const restoreDoc = useMutation({
    mutationFn: (id) => api.post(`/documents/${id}/restore`),
    onSuccess: () => {
      addToast('Document restored.', 'success');
      queryClient.invalidateQueries({ queryKey: ['trashed-documents'] });
    },
  });

  const permDeleteMutation = useMutation({
    mutationFn: ({ type, id }) =>
      api.delete(type === 'record' ? `/records/${id}` : `/documents/${id}`),
    onSuccess: () => {
      addToast('Permanently deleted.', 'success');
      setConfirmTarget(null);
      queryClient.invalidateQueries({ queryKey: ['trashed-records'] });
      queryClient.invalidateQueries({ queryKey: ['trashed-documents'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const records = recData?.records || [];
  const documents = docData?.documents || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Trash
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Restore trashed records and documents, or permanently delete them to free MongoDB GridFS storage.
        </p>
      </div>

      {records.length === 0 && documents.length === 0 ? (
        <EmptyState
          icon={Trash2}
          title="Trash is empty"
          description="Items moved to Trash can be restored or permanently deleted here."
        />
      ) : (
        <div className="space-y-6">
          {records.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Trashed Records
              </h2>
              {records.map((r) => (
                <div key={r._id} className="pn-card p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{r.title}</p>
                    <p className="text-xs text-zinc-500">Trashed: {formatDate(r.trashedAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => restoreRecord.mutate(r._id)}
                      className="pn-btn-secondary py-1 px-3 text-xs min-h-[32px]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTarget({ type: 'record', id: r._id, name: r.title })}
                      className="rounded-[8px] bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Delete Forever
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {documents.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Trashed Documents
              </h2>
              {documents.map((d) => (
                <div key={d._id} className="pn-card p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{d.displayName}</p>
                    <p className="text-xs text-zinc-500">
                      {formatBytes(d.sizeBytes)} • Trashed: {formatDate(d.trashedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => restoreDoc.mutate(d._id)}
                      className="pn-btn-secondary py-1 px-3 text-xs min-h-[32px]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTarget({ type: 'document', id: d._id, name: d.displayName })
                      }
                      className="rounded-[8px] bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Delete Forever
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        danger
        title="Permanent Deletion"
        message={`Permanently delete "${confirmTarget?.name}"? This cannot be undone and removes stored GridFS files.`}
        confirmLabel="Delete Forever"
        loading={permDeleteMutation.isPending}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => permDeleteMutation.mutate(confirmTarget)}
      />
    </div>
  );
}
