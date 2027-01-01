import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/forms/auth-forms';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Create Account',
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const sp = await searchParams;
  const { configured } = getSupabasePublicEnv();

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Join Madadgar</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Find reliable technicians in your locality or build your verified service profile.
        </p>

        <div className="mt-6">
          <RegisterForm
            defaultProvider={sp.role === 'provider'}
            supabaseConfigured={configured}
          />
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
