import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { RequestStatusBadge } from '@/components/requests/status-badge';
import { formatDate } from '@/lib/utils';
import type { RequestStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Admin — Service Requests & Disputes',
};

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdminUser();
  const sp = await searchParams;
  const filter = sp.status || 'all';
  const supabase = await createClient();

  let query = supabase
    ? supabase
        .from('service_requests')
        .select(
          'id, title, city, locality, status, dispute_reason, provider_completion_marked_at, created_at, service_categories(name), provider_profiles(display_name)'
        )
        .order('created_at', { ascending: false })
        .limit(50)
    : null;

  if (query && filter !== 'all') {
    query = query.eq('status', filter);
  }

  const { data } = query ? await query : { data: [] };
  const requests = data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">Requests &amp; Dispute Resolution</h2>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'disputed', 'pending', 'in_progress', 'completed', 'cancelled'].map((s) => (
            <Link
              key={s}
              href={s === 'all' ? '/admin/requests' : `/admin/requests?status=${s}`}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
                filter === s
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {s.replace('_', ' ')}
            </Link>
          ))}
        </div>
      </div>

      {requests.length > 0 ? (
        <div className="space-y-3">
          {requests.map((req) => {
            const prov = Array.isArray(req.provider_profiles)
              ? req.provider_profiles[0]
              : req.provider_profiles;
            return (
              <article
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{req.title}</p>
                  <p className="mt-0.5 text-slate-600">
                    Provider: <strong>{prov?.display_name || '—'}</strong> • {req.locality},{' '}
                    {req.city} • {formatDate(req.created_at)}
                  </p>
                  {req.dispute_reason ? (
                    <p className="mt-1 text-red-700 font-medium">
                      Dispute note: {req.dispute_reason}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2.5">
                  <RequestStatusBadge
                    status={req.status as RequestStatus}
                    providerMarkedDone={Boolean(req.provider_completion_marked_at)}
                  />
                  <Link
                    href={`/dashboard/requests/${req.id}`}
                    className="rounded-xl bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-teal-700"
                  >
                    Inspect / Resolve
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          No service requests match this filter.
        </div>
      )}
    </div>
  );
}
