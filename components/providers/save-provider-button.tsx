'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Flag, Loader2, X } from 'lucide-react';

export function SaveProviderButton({
  providerId,
  initialSaved,
  isAuthenticated,
}: {
  providerId: string;
  initialSaved: boolean;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);

  async function toggleSave() {
    if (!isAuthenticated) {
      router.push(`/login?next=/providers/${providerId}`);
      return;
    }

    setLoading(true);
    try {
      if (saved) {
        const res = await fetch(`/api/saved-providers/${providerId}`, {
          method: 'DELETE',
        });
        if (res.ok) setSaved(false);
      } else {
        const res = await fetch('/api/saved-providers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ providerId }),
        });
        if (res.ok) setSaved(true);
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggleSave}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
        saved
          ? 'border-amber-300 bg-amber-50 text-amber-900'
          : 'border-slate-200 bg-white text-slate-700 hover:border-teal-600'
      }`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-amber-500 text-amber-600' : ''}`} />
      )}
      <span>{saved ? 'Saved' : 'Save Provider'}</span>
    </button>
  );
}

export function ReportModalButton({
  providerId,
  requestId,
  reviewId,
  isAuthenticated,
  label = 'Report Concern',
}: {
  providerId?: string;
  requestId?: string;
  reviewId?: string;
  isAuthenticated: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('Inaccurate service area or misleading info');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: providerId ?? null,
          requestId: requestId ?? null,
          reviewId: reviewId ?? null,
          reason,
          details,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Could not submit report.');
        return;
      }
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!isAuthenticated) {
            router.push('/login');
            return;
          }
          setDone(false);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:border-red-300 hover:text-red-700"
      >
        <Flag className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report a concern"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Report to Madadgar Moderation</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {done ? (
              <div className="mt-4 space-y-3 text-xs text-slate-700">
                <p className="rounded-xl bg-teal-50 p-3 text-teal-900 font-medium">
                  Thank you. Your report has been logged for review by our moderation team.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-xl bg-slate-900 py-2 font-semibold text-white"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submitReport} className="mt-4 space-y-4">
                {error ? (
                  <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{error}</p>
                ) : null}

                <div>
                  <label htmlFor="report-reason" className="block text-xs font-semibold text-slate-800">
                    Reason
                  </label>
                  <select
                    id="report-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="Inaccurate service area or misleading info">
                      Inaccurate service area or misleading info
                    </option>
                    <option value="Inappropriate portfolio photo or review">
                      Inappropriate portfolio photo or review
                    </option>
                    <option value="Safety or conduct concern">Safety or conduct concern</option>
                    <option value="Spam or suspicious rating activity">
                      Spam or suspicious rating activity
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="report-details" className="block text-xs font-semibold text-slate-800">
                    Details (optional)
                  </label>
                  <textarea
                    id="report-details"
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Share factual context to assist moderation..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
