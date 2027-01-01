import Link from 'next/link';
import { requireAuthenticatedUser } from '@/lib/auth/session';

export default async function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAuthenticatedUser('/login?next=/provider/dashboard');

  const navItems = ctx.providerProfile
    ? [
        { href: '/provider/dashboard', label: 'Overview' },
        { href: '/provider/requests', label: 'Job Requests' },
        { href: '/provider/profile/edit', label: 'Profile & Service Areas' },
        { href: '/provider/portfolio', label: 'Portfolio Photos' },
        { href: '/provider/reviews', label: 'Verified Reviews' },
        { href: '/provider/settings', label: 'Availability & Settings' },
      ]
    : [{ href: '/provider/onboarding', label: 'Provider Onboarding' }];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Provider Workspace</h1>
          <p className="text-xs text-slate-600">
            {ctx.providerProfile
              ? `${ctx.providerProfile.display_name} • Approval: ${ctx.providerProfile.approval_status.toUpperCase()}`
              : 'Set up your trade categories, service localities, and portfolio.'}
          </p>
        </div>

        <nav aria-label="Provider dashboard navigation" className="flex flex-wrap gap-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-800"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {children}
    </div>
  );
}
