import Link from 'next/link';
import { requireAuthenticatedUser } from '@/lib/auth/session';

export default async function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAuthenticatedUser('/login?next=/dashboard');

  const navItems = [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/requests', label: 'My Requests' },
    { href: '/dashboard/saved', label: 'Saved Providers' },
    { href: '/dashboard/profile', label: 'Profile & Settings' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Welcome, {ctx.profile.full_name}
          </h1>
          <p className="text-xs text-slate-600">
            Manage your service requests, saved workers, and verified reviews.
          </p>
        </div>

        <nav aria-label="Customer dashboard tabs" className="flex flex-wrap gap-2">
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
