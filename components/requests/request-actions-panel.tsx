'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Star,
} from 'lucide-react';
import type { RequestStatus, Review } from '@/types/database';
import type {
  RequestActorRole,
  RequestTransitionAction,
} from '@/lib/permissions/status-transitions';

export function RequestActionsPanel({
  requestId,
  providerId,
  currentStatus,
  providerCompletionMarkedAt,
  actorRole,
  existingReview,
}: {
  requestId: string;
  providerId: string;
  currentStatus: RequestStatus;
  providerCompletionMarkedAt: string | null;
  actorRole: RequestActorRole;
  existingReview: Review | null;
}) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [pendingAction, setPendingAction] = useState<RequestTransitionAction | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    action: RequestTransitionAction;
    label: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  async function executeTransition(action: RequestTransitionAction) {
    setError(null);
    setPendingAction(action);
    setConfirmAction(null);

    try {
      const res = await fetch(`/api/requests/${requestId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          note: note.trim() || undefined,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Could not update request status.');
        return;
      }

      setNote('');
      router.refresh();
    } catch {
      setError('Network error while updating request status.');
    } finally {
      setPendingAction(null);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setReviewLoading(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          providerId,
          rating,
          comment: comment.trim() || undefined,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Unable to submit review.');
        return;
      }

      setReviewSuccess(true);
      router.refresh();
    } catch {
      setError('Network error while submitting review.');
    } finally {
      setReviewLoading(false);
    }
  }

  const actions: Array<{
    action: RequestTransitionAction;
    label: string;
    style: string;
    requiresConfirm?: boolean;
  }> = [];

  if (actorRole === 'provider') {
    if (currentStatus === 'pending') {
      actions.push({
        action: 'accept',
        label: 'Accept Request',
        style: 'bg-teal-700 text-white hover:bg-teal-800',
      });
      actions.push({
        action: 'reject',
        label: 'Decline Request',
        style: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
        requiresConfirm: true,
      });
    } else if (currentStatus === 'accepted') {
      actions.push({
        action: 'start_work',
        label: 'Mark Work Started',
        style: 'bg-teal-700 text-white hover:bg-teal-800',
      });
      actions.push({
        action: 'cancel',
        label: 'Cancel Accepted Job',
        style: 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
        requiresConfirm: true,
      });
    } else if (currentStatus === 'in_progress' && !providerCompletionMarkedAt) {
      actions.push({
        action: 'mark_work_done',
        label: 'Mark Work Finished (Request Customer Confirmation)',
        style: 'bg-teal-700 text-white hover:bg-teal-800',
      });
    }
  }

  if (actorRole === 'customer') {
    if (currentStatus === 'pending') {
      actions.push({
        action: 'cancel',
        label: 'Cancel Request',
        style: 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
        requiresConfirm: true,
      });
    } else if (currentStatus === 'in_progress' && providerCompletionMarkedAt) {
      actions.push({
        action: 'confirm_completion',
        label: 'Confirm Job Completed',
        style: 'bg-emerald-700 text-white hover:bg-emerald-800',
        requiresConfirm: true,
      });
      actions.push({
        action: 'dispute',
        label: 'Raise a Dispute / Problem',
        style: 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
        requiresConfirm: true,
      });
    } else if (currentStatus === 'accepted' || currentStatus === 'in_progress') {
      actions.push({
        action: 'dispute',
        label: 'Raise a Dispute / Problem',
        style: 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
        requiresConfirm: true,
      });
    } else if (currentStatus === 'completed') {
      actions.push({
        action: 'dispute',
        label: 'Open Post-Completion Dispute (7-day window)',
        style: 'border border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:text-red-700',
        requiresConfirm: true,
      });
    }
  }

  if (actorRole === 'admin' && currentStatus === 'disputed') {
    actions.push({
      action: 'admin_resolve_completed',
      label: 'Resolve Dispute as Completed',
      style: 'bg-emerald-700 text-white hover:bg-emerald-800',
      requiresConfirm: true,
    });
    actions.push({
      action: 'admin_resolve_cancelled',
      label: 'Resolve Dispute as Cancelled',
      style: 'bg-red-700 text-white hover:bg-red-800',
      requiresConfirm: true,
    });
  }

  return (
    <div className="space-y-5">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {actions.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Job Actions</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Status transitions are permanently logged in the request timeline.
            </p>
          </div>

          <div>
            <label htmlFor="transition-note" className="block text-xs font-semibold text-slate-700">
              Optional note / reason
            </label>
            <input
              id="transition-note"
              type="text"
              maxLength={500}
              placeholder="Add helpful context for the timeline (e.g. arrival time or cancellation reason)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            {actions.map((item) => (
              <button
                key={item.action}
                type="button"
                disabled={Boolean(pendingAction)}
                onClick={() => {
                  if (item.requiresConfirm) {
                    setConfirmAction({ action: item.action, label: item.label });
                  } else {
                    void executeTransition(item.action);
                  }
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${item.style}`}
              >
                {pendingAction === item.action ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {confirmAction ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2.5">
              <p className="font-semibold">
                Confirm action: <strong>{confirmAction.label}</strong>?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void executeTransition(confirmAction.action)}
                  className="rounded-lg bg-slate-900 px-3.5 py-1.5 font-semibold text-white hover:bg-slate-800"
                >
                  Yes, confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700"
                >
                  Go back
                </button>
              </div>
            </div>
          ) : null}

          <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2.5">
            <strong>Rules:</strong> Customers can cancel while pending. Jobs require provider
            work-done marking followed by customer confirmation before becoming completed. Disputes
            can be opened during active work or within 7 days of completion.
          </p>
        </section>
      ) : null}

      {/* Verified Review Submission for Customer on Completed Job */}
      {actorRole === 'customer' && currentStatus === 'completed' ? (
        existingReview || reviewSuccess ? (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              <span>Verified Review Submitted</span>
            </div>
            {existingReview ? (
              <div className="mt-2 space-y-1">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < existingReview.rating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                  <span className="ml-1 font-semibold">{existingReview.rating}/5</span>
                </div>
                {existingReview.comment ? <p>{existingReview.comment}</p> : null}
              </div>
            ) : (
              <p className="mt-1">
                Thank you! Your rating has been recorded on the provider’s public trust profile.
              </p>
            )}
          </section>
        ) : (
          <form
            onSubmit={submitReview}
            className="rounded-2xl border border-teal-200 bg-white p-5 space-y-4 shadow-xs"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Leave a Verified Customer Review
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Your job is confirmed completed. Share one honest rating for this request to help
                neighbours evaluate this worker.
              </p>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-800 mb-1.5">
                Star rating (1–5) *
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="rounded-lg p-1 hover:bg-amber-50"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-bold text-slate-800">{rating} / 5</span>
              </div>
            </div>

            <div>
              <label htmlFor="review-comment" className="block text-xs font-semibold text-slate-800">
                Written feedback (optional)
              </label>
              <textarea
                id="review-comment"
                rows={3}
                maxLength={1000}
                placeholder="Was the technician punctual, transparent about costs, and effective?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={reviewLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {reviewLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>{reviewLoading ? 'Submitting review...' : 'Publish Verified Review'}</span>
            </button>
          </form>
        )
      ) : null}
    </div>
  );
}
