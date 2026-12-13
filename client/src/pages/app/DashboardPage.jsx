import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FolderLock,
  ShieldCheck,
  Scale,
  Clock,
  HardDrive,
  Plus,
  Upload,
  FileText,
  Sparkles,
  Share2,
  Laptop,
  Home,
  Wrench,
  FileArchive,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../../services/api';
import { CATEGORY_META, formatBytes, formatDate, getDaysRemaining } from '../../utils/formatters';

export function DashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/dashboard')).data,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-7 w-44 rounded-[8px] bg-zinc-200 dark:bg-zinc-800" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 rounded-[12px] bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="pn-card p-6 text-sm text-red-600 dark:text-red-400">
        Unable to load dashboard statistics. Please refresh the page.
      </div>
    );
  }

  const { stats, categoryCounts, recentRecords, recentDocuments, upcomingReminders } = data;
  const storagePct = Math.min(
    100,
    Math.round(((stats.storageUsedBytes || 0) / (stats.storageQuotaBytes || 1)) * 100)
  );

  const statCards = [
    { label: 'Total Records', value: stats.totalRecords, icon: FolderLock },
    { label: 'Active Warranties', value: stats.activeWarranties, icon: ShieldCheck },
    { label: 'Active Disputes', value: stats.activeDisputes, icon: Scale },
    { label: 'Upcoming Alerts', value: stats.upcomingReminders, icon: Clock },
  ];

  const categories = [
    { key: 'electronics', icon: Laptop, count: categoryCounts.electronics || 0 },
    { key: 'rental', icon: Home, count: categoryCounts.rental || 0 },
    { key: 'repair', icon: Wrench, count: categoryCounts.repair || 0 },
    { key: 'other', icon: FileArchive, count: categoryCounts.other || 0 },
  ];

  const quickActions = [
    { label: 'New Record', to: '/records/new', icon: Plus },
    { label: 'Upload Doc', to: '/records', icon: Upload },
    { label: 'New Dispute', to: '/disputes/new', icon: Scale },
    { label: 'PDF Report', to: '/disputes', icon: FileText },
    { label: 'AI Draft', to: '/disputes', icon: Sparkles },
    { label: 'Share Link', to: '/shared-links', icon: Share2 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Overview
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Your organized records, private GridFS documents, and upcoming deadlines.
          </p>
        </div>
        <Link to="/records/new" className="pn-btn-primary text-[13px]">
          <Plus className="h-4 w-4" />
          New Record
        </Link>
      </div>

      {/* Bento Row 1: Stats + Storage */}
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-3.5">
        {statCards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="pn-card p-4 lg:col-span-2 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
              <span className="text-xs font-medium">{label}</span>
              <Icon className="h-4 w-4 text-[#5E6AD2]" />
            </div>
            <p className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {value}
            </p>
          </div>
        ))}

        <div className="pn-card p-4 col-span-2 lg:col-span-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              GridFS Vault Storage
            </span>
            <HardDrive className="h-4 w-4 text-zinc-400" />
          </div>
          <div>
            <div className="flex items-baseline justify-between text-xs mb-2">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {formatBytes(stats.storageUsedBytes)}
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                {storagePct}% of {formatBytes(stats.storageQuotaBytes)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#5E6AD2] transition-all duration-300"
                style={{ width: `${storagePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bento Row 2: Categories + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {categories.map(({ key, icon: Icon, count }) => {
            const meta = CATEGORY_META[key];
            return (
              <Link
                key={key}
                to={`/records?category=${key}`}
                className={`group rounded-[12px] border p-4 transition-all duration-150 hover:-translate-y-0.5 ${meta.cardBg}`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`h-4 w-4 ${meta.accentColor}`} />
                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="mt-4 text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                  {count}
                </p>
                <p className="mt-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 truncate">
                  {meta.shortLabel}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="pn-card p-4 lg:col-span-4 flex flex-col justify-between">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2.5">
            Quick Actions
          </p>
          <div className="grid grid-cols-3 gap-2">
            {quickActions.map(({ label, to, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                className="flex flex-col items-center justify-center gap-1.5 rounded-[10px] border border-zinc-200/80 bg-zinc-50/70 p-2.5 text-center text-[11px] font-medium text-zinc-700 transition hover:border-[#5E6AD2]/40 hover:bg-indigo-50/50 hover:text-[#5E6AD2] dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-indigo-950/30 dark:hover:text-indigo-300"
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate w-full">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bento Row 3: Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Recent Records */}
        <div className="pn-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Recent Records</h2>
            <Link to="/records" className="text-xs font-medium text-[#5E6AD2] hover:underline">
              View all
            </Link>
          </div>
          {recentRecords.length === 0 ? (
            <p className="text-xs text-zinc-500">No records yet. Add your first record.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {recentRecords.map((r) => (
                <li key={r._id} className="py-2.5 flex items-center justify-between gap-2">
                  <Link
                    to={`/records/${r._id}`}
                    className="text-[13px] font-medium text-zinc-800 hover:text-[#5E6AD2] dark:text-zinc-200 truncate"
                  >
                    {r.title}
                  </Link>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0 ${
                      CATEGORY_META[r.category]?.badgeClass
                    }`}
                  >
                    {CATEGORY_META[r.category]?.shortLabel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Documents */}
        <div className="pn-card p-5 lg:col-span-4">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Recent Documents
            </h2>
            <Link to="/records" className="text-xs font-medium text-[#5E6AD2] hover:underline">
              Vault
            </Link>
          </div>
          {recentDocuments.length === 0 ? (
            <p className="text-xs text-zinc-500">No documents uploaded yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {recentDocuments.map((d) => (
                <li key={d._id} className="py-2.5 flex items-center justify-between gap-2">
                  <Link
                    to={`/records/${d.recordId?._id || d.recordId}`}
                    className="text-[13px] text-zinc-700 hover:text-[#5E6AD2] dark:text-zinc-300 truncate"
                  >
                    {d.displayName}
                  </Link>
                  <span className="text-[11px] text-zinc-400 shrink-0">
                    {formatBytes(d.sizeBytes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upcoming Reminders */}
        <div className="pn-card p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Deadlines</h2>
            <Link to="/reminders" className="text-xs font-medium text-[#5E6AD2] hover:underline">
              Manage
            </Link>
          </div>
          {upcomingReminders.length === 0 ? (
            <p className="text-xs text-zinc-500">No upcoming deadlines.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {upcomingReminders.map((rem) => {
                const days = getDaysRemaining(rem.dueDate);
                return (
                  <li key={rem._id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-zinc-800 dark:text-zinc-200 truncate">
                        {rem.title}
                      </p>
                      <p className="text-[11px] text-zinc-400">{formatDate(rem.dueDate)}</p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0 ${
                        days !== null && days <= 7
                          ? 'bg-red-50 text-red-700 border border-red-200/70 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/50'
                          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {days === null ? '—' : days <= 0 ? 'Due' : `${days}d`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
