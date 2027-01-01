import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Admin Overview',
};

export default async function AdminOverviewPage() {
  await requireAdminUser();
  const supabase = await createClient();

  const [
    usersCount,
    activeProvidersCount,
    pendingProvidersCount,
    pendingRequestsCount,
    completedRequestsCount,
    disputedRequestsCount,
    openReportsCount,
  ] = supabase
    ? await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase
          .from('provider_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('approval_status', 'approved')
          .eq('is_published', true),
        supabase
          .from('provider_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('approval_status', 'pending'),
        supabase
          .from('service_requests')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase
          .from('service_requests')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'completed'),
        supabase
          .from('service_requests')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'disputed'),
        supabase
          .from('reports')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'open'),
      ])
    : Array.from({ length: 7 }, () => ({ count: 0 }));

  const cards = [
    { label: 'Total Users', value: usersCount.count ?? 0, href: '/admin/users' },
    { label: 'Active Approved Providers', value: activeProvidersCount.count ?? 0, href: '/admin/providers' },
    { label: 'Pending Provider Approvals', value: pendingProvidersCount.count ?? 0, href: '/admin/providers?status=pending' },
    { label: 'Pending Requests', value: pendingRequestsCount.count ?? 0, href: '/admin/requests' },
    { label: 'Completed Jobs', value: completedRequestsCount.count ?? 0, href: '/admin/requests?status=completed' },
    { label: 'Disputed Jobs', value: disputedRequestsCount.count ?? 0, href: '/admin/requests?status=disputed' },
    { label: 'Open Abuse Reports', value: openReportsCount.count ?? 0, href: '/admin/reviews-reports' },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Link
          key={card.label}
          href={card.href}
          className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-teal-600"
        >
          <span className="text-xs font-semibold text-slate-500">{card.label}</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{card.value}</p>
        </Link>
      ))}
    </div>
  );
}
