export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="pn-card p-10 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="rounded-[12px] border border-zinc-200 bg-zinc-50 p-3 text-zinc-500 mb-3.5 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400 max-w-sm leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
