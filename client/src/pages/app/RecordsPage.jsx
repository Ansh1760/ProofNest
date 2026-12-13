import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, FolderLock, Trash2, Archive, Eye } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CATEGORY_META, formatDate, getDaysRemaining } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';

export function RecordsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';

  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [warrantyStatus, setWarrantyStatus] = useState('all');
  const [archived, setArchived] = useState('false');
  const [page, setPage] = useState(1);

  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['records', { category, search, warrantyStatus, archived, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        category,
        archived,
        page: String(page),
        limit: '15',
      });
      if (search.trim()) params.set('search', search.trim());
      if (warrantyStatus !== 'all') params.set('warrantyStatus', warrantyStatus);
      return (await api.get(`/records?${params.toString()}`)).data;
    },
  });

  const trashMutation = useMutation({
    mutationFn: (id) => api.post(`/records/${id}/trash`),
    onSuccess: () => {
      addToast('Record moved to Trash.', 'success');
      queryClient.invalidateQueries({ queryKey: ['records'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const archiveMutation = useMutation({
    mutationFn: ({ id, next }) => api.patch(`/records/${id}`, { isArchived: next }),
    onSuccess: () => {
      addToast('Record archive status updated.', 'success');
      queryClient.invalidateQueries({ queryKey: ['records'] });
    },
    onError: (err) => addToast(getApiErrorMessage(err), 'error'),
  });

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    setPage(1);
    if (cat === 'all') searchParams.delete('category');
    else searchParams.set('category', cat);
    setSearchParams(searchParams);
  };

  const records = data?.records || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            My Records
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Manage warranties, rental agreements, repairs, and documents.
          </p>
        </div>
        <Link to="/records/new" className="pn-btn-primary text-[13px]">
          <Plus className="h-4 w-4" />
          New Record
        </Link>
      </div>

      {/* Filters */}
      <div className="pn-card p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'electronics', label: 'Electronics & Warranty' },
            { id: 'rental', label: 'PG & Rental' },
            { id: 'repair', label: 'Repair & Services' },
            { id: 'other', label: 'Other Documents' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleCategoryChange(tab.id)}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-medium transition ${
                category === tab.id
                  ? 'bg-[#5E6AD2] text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by title, notes, tag..."
              className="pn-input pl-8.5 text-[13px]"
            />
          </div>
          <select
            value={warrantyStatus}
            onChange={(e) => {
              setWarrantyStatus(e.target.value);
              setPage(1);
            }}
            className="pn-input text-[13px]"
            aria-label="Filter by expiry status"
          >
            <option value="all">All Expiry Statuses</option>
            <option value="active">Active (Not Expired)</option>
            <option value="expiring_soon">Expiring Within 30 Days</option>
            <option value="expired">Expired</option>
          </select>
          <select
            value={archived}
            onChange={(e) => {
              setArchived(e.target.value);
              setPage(1);
            }}
            className="pn-input text-[13px]"
            aria-label="Filter by archive status"
          >
            <option value="false">Active Records</option>
            <option value="true">Archived Records</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="pn-card p-8 text-center text-xs text-zinc-500">Loading records...</div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={FolderLock}
          title="No records found"
          description="Create a record to start organizing your bills, warranties, rental agreements, and proofs."
          action={
            <Link to="/records/new" className="pn-btn-primary">
              <Plus className="h-4 w-4" />
              New Record
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden md:block pn-card overflow-hidden">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] uppercase tracking-wider text-zinc-500 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Record Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Docs</th>
                  <th className="px-4 py-3 font-medium">Expiry / Deadline</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {records.map((r) => {
                  const days = getDaysRemaining(r.expiryDate);
                  return (
                    <tr key={r._id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="px-4 py-3">
                        <Link
                          to={`/records/${r._id}`}
                          className="font-medium text-zinc-900 hover:text-[#5E6AD2] dark:text-zinc-100"
                        >
                          {r.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            CATEGORY_META[r.category]?.badgeClass
                          }`}
                        >
                          {CATEGORY_META[r.category]?.shortLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">{r.documentCount || 0}</td>
                      <td className="px-4 py-3">
                        {r.expiryDate ? (
                          <span
                            className={
                              days !== null && days < 0
                                ? 'text-red-600 dark:text-red-400 font-medium'
                                : 'text-zinc-700 dark:text-zinc-300'
                            }
                          >
                            {formatDate(r.expiryDate)}
                            {days !== null && (
                              <span className="ml-1.5 text-xs text-zinc-400">
                                ({days < 0 ? 'Expired' : `${days}d left`})
                              </span>
                            )}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/records/${r._id}`}
                            className="rounded-[8px] p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => archiveMutation.mutate({ id: r._id, next: !r.isArchived })}
                            className="rounded-[8px] p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                            title={r.isArchived ? 'Unarchive' : 'Archive'}
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => trashMutation.mutate(r._id)}
                            className="rounded-[8px] p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                            title="Move to trash"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {records.map((r) => (
              <div key={r._id} className="pn-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/records/${r._id}`} className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">
                    {r.title}
                  </Link>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0 ${
                      CATEGORY_META[r.category]?.badgeClass
                    }`}
                  >
                    {CATEGORY_META[r.category]?.shortLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>{r.documentCount || 0} document(s)</span>
                  <span>Expiry: {formatDate(r.expiryDate)}</span>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <Link to={`/records/${r._id}`} className="pn-btn-secondary py-1 px-3 text-xs min-h-[32px]">
                    Open Vault
                  </Link>
                  <button
                    type="button"
                    onClick={() => trashMutation.mutate(r._id)}
                    className="rounded-[8px] border border-red-200 px-3 py-1 text-xs font-medium text-red-600 dark:border-red-900/60 dark:text-red-400 min-h-[32px]"
                  >
                    Trash
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="pn-btn-secondary text-xs"
              >
                Previous
              </button>
              <span className="text-xs text-zinc-500">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="pn-btn-secondary text-xs"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
