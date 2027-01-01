import type { RequestStatus } from '@/types/database';

const STATUS_STYLES: Record<RequestStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending Provider Response',
    className: 'bg-amber-50 text-amber-900 ring-1 ring-amber-200',
  },
  accepted: {
    label: 'Accepted',
    className: 'bg-sky-50 text-sky-900 ring-1 ring-sky-200',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200',
  },
  completed: {
    label: 'Completed & Confirmed',
    className: 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200',
  },
  rejected: {
    label: 'Declined by Provider',
    className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  },
  disputed: {
    label: 'Under Dispute Review',
    className: 'bg-red-50 text-red-900 ring-1 ring-red-200',
  },
};

export function RequestStatusBadge({
  status,
  providerMarkedDone = false,
}: {
  status: RequestStatus;
  providerMarkedDone?: boolean;
}) {
  if (status === 'in_progress' && providerMarkedDone) {
    return (
      <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900 ring-1 ring-teal-300">
        Work Finished — Awaiting Customer Confirmation
      </span>
    );
  }

  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.pending;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}
