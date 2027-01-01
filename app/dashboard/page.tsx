import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Bookmark, ClipboardList, Search, Wrench } from 'lucide-react';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { RequestStatusBadge } from '@/components/requests/status-badge';
import { formatDate } from '@/lib/utils';
import type { RequestStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Customer Dashboard',
};

export default async function CustomerDashboardPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/dashboard');
  const supabase = await createClient();

  const [requestsRes, savedCountRes] = supabase
    ? await Promise.all([
        supabase
          .from('service_requests')
          .select(
            'id, title, city, locality, status, provider_completion_marked_at, created_at, service_categories(name), provider_profiles(display_name)',
            { count: 'exact' }
          )
          .eq('customer_id', ctx.userId)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('saved_providers')
          .select('provider_id', { count: 'exact', head: true })
          .eq('customer_id', ctx.userId),
      ])
    : [{ data: [], count: 0 }, { count: 0 }];

  const recentRequests = (requestsRes.data ?? []) as Array<{
    id: string;
    title: string;
    city: string;
    locality: string;
    status: RequestStatus;
    provider_completion_marked_at: string | null;
    created_at: string;
    service_categories: { name?: string } | Array<{ name?: string }> | null;
    provider_profiles: { display_name?: string } | Array<{ display_name?: string }> | null;
  }>;

  return (
    <div className="space-y-8">
      {/* Quick Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Requests</span>
            <ClipboardList className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{requestsRes.count ?? 0}</p>
          <Link
            href="/dashboard/requests"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
          >
            View all requests <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Saved Providers</span>
            <Bookmark className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{savedCountRes.count ?? 0}</p>
          <Link
            href="/dashboard/saved"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
          >
            View saved workers <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-teal-900">Need a Technician?</span>
            <Search className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-2 text-xs text-teal-900 leading-relaxed">
            Search approved electricians, plumbers, AC mechanics, and solar technicians in your
            locality.
          </p>
          <Link
            href="/search"
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Find Providers
          </Link>
        </div>
      </div>

      {/* Recent Requests */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Service Requests</h2>
          <Link
            href="/dashboard/requests"
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            See all
          </Link>
        </div>

        {recentRequests.length > 0 ? (
          <div className="mt-4 divide-y divide-slate-100">
            {recentRequests.map((req) => {
              const cat = Array.isArray(req.service_categories)
                ? req.service_categories[0]
                : req.service_categories;
              const prov = Array.isArray(req.provider_profiles)
                ? req.provider_profiles[0]
                : req.provider_profiles;

              return (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <Link
                      href={`/dashboard/requests/${req.id}`}
                      className="text-sm font-bold text-slate-900 hover:text-teal-700"
                    >
                      {req.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {cat?.name || 'Service'} • Provider:{' '}
                      <strong>{prov?.display_name || 'Assigned Worker'}</strong> • {req.locality},{' '}
                      {req.city} • {formatDate(req.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <RequestStatusBadge
                      status={req.status}
                      providerMarkedDone={Boolean(req.provider_completion_marked_at)}
                    />
                    <Link
                      href={`/dashboard/requests/${req.id}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <Wrench className="mx-auto h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs font-medium text-slate-600">
              You have not submitted any service requests yet.
            </p>
            <Link
              href="/search"
              className="mt-4 inline-block rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Browse Nearby Providers
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
