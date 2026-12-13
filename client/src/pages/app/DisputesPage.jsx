import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Scale, Search } from 'lucide-react';
import { api } from '../../services/api';
import { DISPUTE_STATUS_META, formatDate } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';

export function DisputesPage() {
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['disputes', { status, search }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status !== 'all') params.set('status', status);
      if (search.trim()) params.set('search', search.trim());
      return (await api.get(`/disputes?${params.toString()}`)).data;
    },
  });

  const disputes = data?.disputes || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Disputes
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Organize evidence timelines, completeness checklists, complaint drafts, and PDF reports.
          </p>
        </div>
        <Link to="/disputes/new" className="pn-btn-primary text-[13px]">
          <Plus className="h-4 w-4" />
          New Dispute
        </Link>
      </div>

      <div className="pn-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search disputes or counterparties..."
            className="pn-input pl-8.5 text-[13px]"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="pn-input text-[13px]"
          aria-label="Filter by dispute status"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="awaiting_response">Awaiting Response</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {isLoading ? (
        <div className="pn-card p-8 text-center text-xs text-zinc-500">Loading disputes...</div>
      ) : disputes.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="No disputes yet"
          description="Link a dispute to any record to organize timelines, check evidence completeness, and export PDF reports."
          action={
            <Link to="/disputes/new" className="pn-btn-primary">
              <Plus className="h-4 w-4" />
              New Dispute
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {disputes.map((d) => {
            const st = DISPUTE_STATUS_META[d.status] || DISPUTE_STATUS_META.open;
            return (
              <Link
                key={d._id}
                to={`/disputes/${d._id}`}
                className="pn-card p-5 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{d.title}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium shrink-0 ${st.className}`}>
                      {st.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Counterparty: {d.counterparty} • Record: {d.recordId?.title || 'Linked'}
                  </p>
                  <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                    {d.problemDescription}
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80">
                  <span>Amount: {d.disputedAmount ?? 0}</span>
                  <span>Created {formatDate(d.createdAt)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
