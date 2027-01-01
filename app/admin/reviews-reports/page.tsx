import type { Metadata } from 'next';
import { requireAdminUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  ReportStatusControls,
  ReviewVisibilityControls,
} from '@/components/admin/admin-controls';
import { formatDate } from '@/lib/utils';
import type { ReportStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Admin — Reviews & Abuse Reports',
};

export default async function AdminReviewsReportsPage() {
  await requireAdminUser();
  const supabase = await createClient();

  const [reportsRes, reviewsRes] = supabase
    ? await Promise.all([
        supabase
          .from('reports')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(40),
        supabase
          .from('reviews')
          .select('*, provider_profiles(display_name)')
          .order('created_at', { ascending: false })
          .limit(40),
      ])
    : [{ data: [] }, { data: [] }];

  const reports = reportsRes.data ?? [];
  const reviews = reviewsRes.data ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Reports Queue */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Abuse &amp; Safety Reports</h2>
        {reports.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {reports.map((rep) => (
              <div key={rep.id} className="py-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{rep.reason}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold uppercase text-slate-700">
                    {rep.status}
                  </span>
                </div>
                {rep.details ? <p className="mt-1 text-slate-600">{rep.details}</p> : null}
                <p className="mt-1 text-[11px] text-slate-400">{formatDate(rep.created_at)}</p>
                <ReportStatusControls
                  reportId={rep.id}
                  currentStatus={rep.status as ReportStatus}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No reports submitted.</p>
        )}
      </section>

      {/* Reviews Moderation */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Customer Reviews Moderation</h2>
        {reviews.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {reviews.map((rev) => {
              const prov = Array.isArray(rev.provider_profiles)
                ? rev.provider_profiles[0]
                : rev.provider_profiles;
              return (
                <div key={rev.id} className="py-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {rev.reviewer_name} → {prov?.display_name || 'Provider'} ({rev.rating}/5)
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        rev.is_hidden
                          ? 'bg-red-50 text-red-800'
                          : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {rev.is_hidden ? 'Hidden' : 'Visible'}
                    </span>
                  </div>
                  {rev.comment ? <p className="text-slate-600">{rev.comment}</p> : null}
                  {rev.moderation_reason ? (
                    <p className="text-[11px] text-amber-800">
                      Audit note: {rev.moderation_reason}
                    </p>
                  ) : null}
                  <ReviewVisibilityControls reviewId={rev.id} isHidden={rev.is_hidden} />
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No customer reviews submitted yet.</p>
        )}
      </section>
    </div>
  );
}
