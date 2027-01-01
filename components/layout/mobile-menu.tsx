'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Menu, ShieldCheck, User, Wrench, X } from 'lucide-react';
import type { UserRole } from '@/types/database';

export function HeaderUserActions({
  userId,
  fullName,
  role,
  hasProviderProfile,
}: {
  userId: string | null;
  fullName: string | null;
  role: UserRole | null;
  hasProviderProfile: boolean;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setMobileOpen(false);
      router.push('/');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <div className="hidden md:flex items-center gap-2.5">
        {userId ? (
          <>
            {role === 'admin' ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            ) : null}

            {hasProviderProfile || role === 'provider' ? (
              <Link
                href="/provider/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
              >
                <Wrench className="h-3.5 w-3.5" />
                Provider Desk
              </Link>
            ) : (
              <Link
                href="/provider/onboarding"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700"
              >
                Become a Worker
              </Link>
            )}

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <User className="h-3.5 w-3.5" />
              {fullName ? fullName.split(' ')[0] : 'Dashboard'}
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:border-red-300 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
            >
              Get Started
            </Link>
          </>
        )}
      </div>

      {/* Mobile menu button */}
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={mobileOpen}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 md:hidden"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {mobileOpen ? (
        <div className="fixed inset-x-0 top-16 z-40 border-b border-slate-200 bg-white p-4 shadow-lg md:hidden">
          <nav className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
            <Link
              href="/search"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Find Nearby Workers
            </Link>
            <Link
              href="/services"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Service Categories
            </Link>
            <Link
              href="/how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              How It Works
            </Link>
            <Link
              href="/safety"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Trust & Safety
            </Link>

            <div className="my-2 border-t border-slate-100 pt-2">
              {userId ? (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-slate-900 px-4 py-2.5 text-center font-semibold text-white"
                  >
                    Customer Dashboard
                  </Link>
                  <Link
                    href={hasProviderProfile || role === 'provider' ? '/provider/dashboard' : '/provider/onboarding'}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-center font-semibold text-teal-900"
                  >
                    {hasProviderProfile || role === 'provider'
                      ? 'Provider Workspace'
                      : 'Join as a Service Provider'}
                  </Link>
                  {role === 'admin' ? (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-center font-semibold text-amber-900"
                    >
                      Admin Moderation Console
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-center font-medium text-red-600 hover:bg-red-50"
                  >
                    {signingOut ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-center font-semibold text-slate-800"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-teal-700 px-4 py-2.5 text-center font-semibold text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </>
  );
}
