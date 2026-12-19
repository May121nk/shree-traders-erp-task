const ORDER_STATUS_STYLES = {
  draft: {
    pill: 'bg-slate-100 text-slate-700 ring-slate-300/70',
    dot: 'bg-slate-400',
  },
  confirmed: {
    pill: 'bg-amber-50 text-amber-800 ring-amber-300/70',
    dot: 'bg-amber-500',
  },
  invoiced: {
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-300/70',
    dot: 'bg-emerald-500',
  },
  cancelled: {
    pill: 'bg-rose-50 text-rose-700 ring-rose-300/70',
    dot: 'bg-rose-500',
  },
};

const MOVEMENT_STYLES = {
  opening: {
    pill: 'bg-sky-50 text-sky-700 ring-sky-200',
    dot: 'bg-sky-500',
  },
  sale: {
    pill: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  reversal: {
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
};

export function OrderStatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const style = ORDER_STATUS_STYLES[key] || ORDER_STATUS_STYLES.draft;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {key || 'unknown'}
    </span>
  );
}

export function MovementTypeBadge({ type }) {
  const key = String(type || '').toLowerCase();
  const style = MOVEMENT_STYLES[key] || {
    pill: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {key}
    </span>
  );
}
