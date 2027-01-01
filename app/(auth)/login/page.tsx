import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/forms/auth-forms';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Sign In',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const { configured } = getSupabasePublicEnv();

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Sign in to request services, manage jobs, or update your worker profile.
        </p>

        <div className="mt-6">
          <LoginForm
            nextPath={sp.next}
            initialError={sp.error}
            supabaseConfigured={configured}
          />
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          New to Madadgar?{' '}
          <Link href="/register" className="font-semibold text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
