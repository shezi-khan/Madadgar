import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { ProviderModerationControls } from '@/components/admin/admin-controls';
import { formatDate } from '@/lib/utils';
import type { ApprovalStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'Admin — Provider Approval Queue',
};

export default async function AdminProvidersPage({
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
        .from('provider_profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)
    : null;

  if (query && filter !== 'all') {
    query = query.eq('approval_status', filter);
  }

  const { data } = query ? await query : { data: [] };
  const providers = data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">Provider Approval &amp; Moderation</h2>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'pending', 'approved', 'rejected', 'suspended'].map((s) => (
            <Link
              key={s}
              href={s === 'all' ? '/admin/providers' : `/admin/providers?status=${s}`}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
                filter === s
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {s}
            </Link>
          ))}
        </div>
      </div>

      {providers.length > 0 ? (
        <div className="space-y-4">
          {providers.map((p) => (
            <article
              key={p.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link
                    href={`/providers/${p.id}`}
                    className="text-base font-bold text-slate-900 hover:text-teal-700"
                  >
                    {p.display_name}
                  </Link>
                  <p className="text-xs text-slate-600">
                    {p.headline} • Area: <strong>{p.locality}, {p.city}</strong> ({p.service_radius_km}{' '}
                    km)
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-slate-800">
                  {p.approval_status}
                </span>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2">{p.bio}</p>
              <p className="text-[11px] text-slate-400">
                Joined {formatDate(p.created_at)} • Email verified:{' '}
                {p.email_verified ? 'Yes' : 'No'} • Completed jobs: {p.completed_jobs_count}
              </p>

              <ProviderModerationControls
                providerId={p.id}
                currentStatus={p.approval_status as ApprovalStatus}
              />
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          No provider profiles found for this filter.
        </div>
      )}
    </div>
  );
}
