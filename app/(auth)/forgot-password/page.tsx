import type { Metadata } from 'next';
import Link from 'next/link';
import { ForgotPasswordForm } from '@/components/forms/auth-forms';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Reset Password',
};

export default function ForgotPasswordPage() {
  const { configured } = getSupabasePublicEnv();

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Password recovery</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter your email address and we will send you a secure reset link.
        </p>

        <div className="mt-6">
          <ForgotPasswordForm supabaseConfigured={configured} />
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          Remembered your password?{' '}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
