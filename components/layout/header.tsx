import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { getCurrentUserContext } from '@/lib/auth/session';
import { NotificationBell } from '@/components/layout/notification-bell';
import { HeaderUserActions } from '@/components/layout/mobile-menu';

export async function Header() {
  const ctx = await getCurrentUserContext();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm transition group-hover:bg-teal-800">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">Madadgar</span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 -mt-1">
                Trusted Local Services
              </span>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/search" className="hover:text-teal-700 transition">
              Find Workers
            </Link>
            <Link href="/services" className="hover:text-teal-700 transition">
              Categories
            </Link>
            <Link href="/how-it-works" className="hover:text-teal-700 transition">
              How It Works
            </Link>
            <Link href="/safety" className="hover:text-teal-700 transition">
              Trust &amp; Safety
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {ctx.userId ? (
            <NotificationBell
              initialUnread={ctx.unreadNotifications}
              isProvider={Boolean(ctx.providerProfile || ctx.profile?.role === 'provider')}
            />
          ) : null}

          <HeaderUserActions
            userId={ctx.userId}
            fullName={ctx.profile?.full_name ?? null}
            role={ctx.profile?.role ?? null}
            hasProviderProfile={Boolean(ctx.providerProfile)}
          />
        </div>
      </div>
    </header>
  );
}
