import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/forms/auth-forms';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Set New Password',
};

export default function ResetPasswordPage() {
  const { configured } = getSupabasePublicEnv();

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Choose a new password</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Set a strong password of at least 8 characters for your Madadgar account.
        </p>

        <div className="mt-6">
          <ResetPasswordForm supabaseConfigured={configured} />
        </div>
      </div>
    </div>
  );
}
