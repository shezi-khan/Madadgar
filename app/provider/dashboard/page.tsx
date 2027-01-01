import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Star,
} from 'lucide-react';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { RequestStatusBadge } from '@/components/requests/status-badge';
import { formatDate } from '@/lib/utils';
import type { RequestStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Provider Dashboard',
};

export default async function ProviderDashboardPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/provider/dashboard');
  if (!ctx.providerProfile) {
    redirect('/provider/onboarding');
  }

  const provider = ctx.providerProfile;
  const supabase = await createClient();

  const [requestsRes, portfolioCountRes] = supabase
    ? await Promise.all([
        supabase
          .from('service_requests')
          .select(
            'id, title, city, locality, status, provider_completion_marked_at, created_at, service_categories(name)',
            { count: 'exact' }
          )
          .eq('provider_id', provider.id)
          .order('created_at', { ascending: false })
          .limit(6),
        supabase
          .from('provider_portfolio')
          .select('id', { count: 'exact', head: true })
          .eq('provider_id', provider.id),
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
  }>;

  return (
    <div className="space-y-6">
      {/* Approval Banner */}
      {provider.approval_status === 'approved' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>
              <strong>Madadgar profile approved:</strong> Your profile is{' '}
              {provider.is_published ? 'live in area search results.' : 'currently unpublished.'}
            </span>
          </div>
          <Link
            href={`/providers/${provider.id}`}
            className="inline-flex items-center gap-1 font-semibold text-emerald-900 underline"
          >
            View public profile <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
          <div>
            <p className="font-bold">
              Approval Status: {provider.approval_status.toUpperCase()}
            </p>
            <p className="mt-0.5">
              {provider.approval_status === 'pending'
                ? 'Your profile is queued for administrator review. Add genuine portfolio photographs to strengthen your listing.'
                : provider.approval_note ||
                  'Please review your profile details or contact platform support.'}
            </p>
          </div>
        </div>
      )}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Assigned Requests</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{requestsRes.count ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Completed Jobs</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-teal-700" />
            {provider.completed_jobs_count}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Verified Rating</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 flex items-center gap-1.5">
            <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
            {provider.review_count > 0
              ? `${Number(provider.average_rating).toFixed(1)} (${provider.review_count})`
              : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Portfolio Photos</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-teal-700" />
            {portfolioCountRes.count ?? 0}
          </p>
        </div>
      </div>

      {/* Incoming Requests */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Incoming Requests</h2>
          <Link
            href="/provider/requests"
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            All requests
          </Link>
        </div>

        {recentRequests.length > 0 ? (
          <div className="mt-4 divide-y divide-slate-100">
            {recentRequests.map((req) => {
              const cat = Array.isArray(req.service_categories)
                ? req.service_categories[0]
                : req.service_categories;
              return (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <Link
                      href={`/provider/requests/${req.id}`}
                      className="text-sm font-bold text-slate-900 hover:text-teal-700"
                    >
                      {req.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {cat?.name || 'Service'} • {req.locality}, {req.city} •{' '}
                      {formatDate(req.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <RequestStatusBadge
                      status={req.status}
                      providerMarkedDone={Boolean(req.provider_completion_marked_at)}
                    />
                    <Link
                      href={`/provider/requests/${req.id}`}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
            No customer requests assigned yet. Keep your availability updated and portfolio photos
            complete.
          </p>
        )}
      </section>
    </div>
  );
}
