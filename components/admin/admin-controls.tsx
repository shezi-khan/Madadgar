'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { slugify } from '@/lib/utils';
import type { ApprovalStatus, ReportStatus, ServiceCategory } from '@/types/database';

export function ProviderModerationControls({
  providerId,
  currentStatus,
}: {
  providerId: string;
  currentStatus: ApprovalStatus;
}) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<ApprovalStatus | null>(null);
  const [loading, setLoading] = useState(false);

  async function applyStatus(target: ApprovalStatus) {
    setLoading(true);
    setConfirmTarget(null);
    try {
      await fetch('/api/admin/providers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId,
          approvalStatus: target,
          note: note.trim() || undefined,
        }),
      });
      setNote('');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2.5 pt-2">
      <input
        type="text"
        placeholder="Moderation note (recorded in audit log)..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
      />
      <div className="flex flex-wrap gap-2">
        {currentStatus !== 'approved' ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => setConfirmTarget('approved')}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            {currentStatus === 'suspended' ? 'Reactivate & Approve' : 'Approve Listing'}
          </button>
        ) : null}

        {currentStatus === 'pending' ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => setConfirmTarget('rejected')}
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
          >
            Reject
          </button>
        ) : null}

        {currentStatus !== 'suspended' ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => setConfirmTarget('suspended')}
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Suspend
          </button>
        ) : null}
      </div>

      {confirmTarget ? (
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs space-y-2">
          <p className="font-semibold text-slate-900">
            Confirm setting provider status to{' '}
            <span className="uppercase">{confirmTarget}</span>?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void applyStatus(confirmTarget)}
              className="rounded-lg bg-slate-900 px-3 py-1 font-semibold text-white"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmTarget(null)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CategoryCreateForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('wrench');
  const [sortOrder, setSortOrder] = useState('15');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          slug: slug || slugify(name),
          description,
          icon,
          isActive: true,
          sortOrder: Number(sortOrder || 0),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Could not create category.');
        return;
      }
      setName('');
      setSlug('');
      setDescription('');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleCreate}
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
    >
      <h3 className="text-sm font-bold text-slate-900">Create New Service Category</h3>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-4">
        <input
          type="text"
          required
          placeholder="Category name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slug) setSlug(slugify(e.target.value));
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <input
          type="text"
          required
          placeholder="url-slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <select
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="wrench">Wrench</option>
          <option value="zap">Electrical (Zap)</option>
          <option value="droplets">Plumbing (Droplets)</option>
          <option value="wind">HVAC (Wind)</option>
          <option value="sun">Solar (Sun)</option>
          <option value="hammer">Carpentry (Hammer)</option>
          <option value="paintbrush">Painting</option>
          <option value="layers">Masonry (Layers)</option>
          <option value="cpu">Appliances (CPU)</option>
        </select>
        <input
          type="number"
          placeholder="Sort order"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
      </div>
      <input
        type="text"
        placeholder="Short description..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
      />
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        <span>Add Category</span>
      </button>
    </form>
  );
}

export function CategoryToggleButton({ category }: { category: ServiceCategory }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    try {
      await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description || '',
          icon: category.icon,
          isActive: !category.is_active,
          sortOrder: category.sort_order,
        }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={() => void toggle()}
      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600"
    >
      {category.is_active ? 'Deactivate' : 'Activate'}
    </button>
  );
}

export function ReviewVisibilityControls({
  reviewId,
  isHidden,
}: {
  reviewId: string;
  isHidden: boolean;
}) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function toggleVisibility() {
    if (reason.trim().length < 3) return;
    setLoading(true);
    try {
      await fetch('/api/admin/moderation', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'review',
          reviewId,
          isHidden: !isHidden,
          reason: reason.trim(),
        }),
      });
      setConfirmOpen(false);
      setReason('');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      {!confirmOpen ? (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-red-400"
        >
          {isHidden ? 'Restore Review' : 'Hide Review'}
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Audit reason (required)..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
          />
          <button
            type="button"
            disabled={loading || reason.trim().length < 3}
            onClick={() => void toggleVisibility()}
            className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white disabled:opacity-40"
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(false)}
            className="text-xs text-slate-500 hover:underline"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export function ReportStatusControls({
  reportId,
  currentStatus,
}: {
  reportId: string;
  currentStatus: ReportStatus;
}) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  async function updateReport(status: 'under_review' | 'resolved' | 'dismissed') {
    setLoading(true);
    try {
      await fetch('/api/admin/moderation', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'report',
          reportId,
          status,
          resolutionNote: note.trim() || undefined,
        }),
      });
      setNote('');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (currentStatus === 'resolved' || currentStatus === 'dismissed') {
    return null;
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <input
        type="text"
        placeholder="Resolution note..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
      />
      {currentStatus === 'open' ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => void updateReport('under_review')}
          className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
        >
          Under Review
        </button>
      ) : null}
      <button
        type="button"
        disabled={loading}
        onClick={() => void updateReport('resolved')}
        className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white"
      >
        Resolve
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => void updateReport('dismissed')}
        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
      >
        Dismiss
      </button>
    </div>
  );
}
