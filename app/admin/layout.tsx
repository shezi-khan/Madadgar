import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { requireAdminUser } from '@/lib/auth/session';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminUser();

  const navItems = [
    { href: '/admin', label: 'Metrics' },
    { href: '/admin/providers', label: 'Providers Queue' },
    { href: '/admin/users', label: 'Users' },
    { href: '/admin/categories', label: 'Categories' },
    { href: '/admin/requests', label: 'Requests & Disputes' },
    { href: '/admin/reviews-reports', label: 'Reviews & Reports' },
    { href: '/admin/audit-log', label: 'Audit Log' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Admin Moderation Console</h1>
            <p className="text-xs text-slate-600">
              All moderation actions are server-authorized and recorded in the immutable audit log.
            </p>
          </div>
        </div>

        <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-800"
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
