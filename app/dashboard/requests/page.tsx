import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { RequestStatusBadge } from '@/components/requests/status-badge';
import { formatDate } from '@/lib/utils';
import type { RequestStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'My Service Requests',
};

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'disputed', label: 'Disputed' },
];

export default async function CustomerRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const activeStatus = sp.status || 'all';
  const ctx = await requireAuthenticatedUser('/login?next=/dashboard/requests');
  const supabase = await createClient();

  let query = supabase
    ? supabase
        .from('service_requests')
        .select(
          'id, title, city, locality, preferred_date, status, provider_completion_marked_at, created_at, service_categories(name), provider_profiles(id, display_name)'
        )
        .eq('customer_id', ctx.userId)
        .order('created_at', { ascending: false })
    : null;

  if (query && activeStatus !== 'all') {
    query = query.eq('status', activeStatus);
  }

  const { data } = query ? await query : { data: [] };
  const requests = (data ?? []) as Array<{
    id: string;
    title: string;
    city: string;
    locality: string;
    preferred_date: string | null;
    status: RequestStatus;
    provider_completion_marked_at: string | null;
    created_at: string;
    service_categories: { name?: string } | Array<{ name?: string }> | null;
    provider_profiles:
      | { id?: string; display_name?: string }
      | Array<{ id?: string; display_name?: string }>
      | null;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">My Service Requests</h2>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <Link
              key={tab.key}
              href={
                tab.key === 'all'
                  ? '/dashboard/requests'
                  : `/dashboard/requests?status=${tab.key}`
              }
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeStatus === tab.key
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-teal-600'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      {requests.length > 0 ? (
        <div className="space-y-3">
          {requests.map((req) => {
            const cat = Array.isArray(req.service_categories)
              ? req.service_categories[0]
              : req.service_categories;
            const prov = Array.isArray(req.provider_profiles)
              ? req.provider_profiles[0]
              : req.provider_profiles;

            return (
              <article
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <Link
                    href={`/dashboard/requests/${req.id}`}
                    className="text-base font-bold text-slate-900 hover:text-teal-700"
                  >
                    {req.title}
                  </Link>
                  <p className="mt-1 text-xs text-slate-600">
                    Category: <strong>{cat?.name || 'Service'}</strong> • Provider:{' '}
                    <strong>{prov?.display_name || 'Provider'}</strong> • Area: {req.locality},{' '}
                    {req.city}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Submitted {formatDate(req.created_at)}
                    {req.preferred_date ? ` • Preferred date: ${req.preferred_date}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <RequestStatusBadge
                    status={req.status}
                    providerMarkedDone={Boolean(req.provider_completion_marked_at)}
                  />
                  <Link
                    href={`/dashboard/requests/${req.id}`}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    Open Timeline
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-600">
          No service requests found for this status filter.
        </div>
      )}
    </div>
  );
}
