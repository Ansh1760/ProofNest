export function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / 1024 ** idx;
  return `${val >= 10 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function getDaysRemaining(dateVal) {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

export const CATEGORY_META = {
  electronics: {
    label: 'Electronics & Warranty',
    shortLabel: 'Electronics',
    cardBg: 'bg-indigo-50/50 border-indigo-200/70 dark:bg-indigo-950/20 dark:border-indigo-900/40',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border border-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
    accentColor: 'text-[#5E6AD2] dark:text-indigo-400',
  },
  rental: {
    label: 'PG & Rental',
    shortLabel: 'PG & Rental',
    cardBg: 'bg-emerald-50/50 border-emerald-200/70 dark:bg-emerald-950/20 dark:border-emerald-900/40',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    accentColor: 'text-emerald-600 dark:text-emerald-400',
  },
  repair: {
    label: 'Repair & Services',
    shortLabel: 'Repair',
    cardBg: 'bg-amber-50/50 border-amber-200/70 dark:bg-amber-950/20 dark:border-amber-900/40',
    badgeClass:
      'bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    accentColor: 'text-amber-600 dark:text-amber-400',
  },
  other: {
    label: 'Other Documents',
    shortLabel: 'Other Docs',
    cardBg: 'bg-zinc-100/70 border-zinc-200/80 dark:bg-zinc-900/50 dark:border-zinc-800',
    badgeClass:
      'bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    accentColor: 'text-zinc-600 dark:text-zinc-400',
  },
};

export const DISPUTE_STATUS_META = {
  open: {
    label: 'Open',
    className:
      'bg-blue-50 text-blue-700 border border-blue-200/70 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
  },
  in_progress: {
    label: 'In Progress',
    className:
      'bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  },
  awaiting_response: {
    label: 'Awaiting Response',
    className:
      'bg-purple-50 text-purple-700 border border-purple-200/70 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60',
  },
  resolved: {
    label: 'Resolved',
    className:
      'bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  closed: {
    label: 'Closed',
    className:
      'bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
};
