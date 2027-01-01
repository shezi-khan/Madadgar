import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Provider Settings',
};

export default async function ProviderSettingsPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/provider/settings');
  if (!ctx.providerProfile) {
    redirect('/provider/onboarding');
  }

  const p = ctx.providerProfile;

  return (
    <div className="max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Availability &amp; Listing Settings</h2>
        <p className="mt-1 text-xs text-slate-600">
          Review your current listing status and jump directly to availability or account settings.
        </p>
      </div>

      <dl className="divide-y divide-slate-100 text-xs">
        <div className="flex justify-between py-3">
          <dt className="font-semibold text-slate-700">Current Availability</dt>
          <dd className="font-bold uppercase text-teal-800">{p.availability_status}</dd>
        </div>
        <div className="flex justify-between py-3">
          <dt className="font-semibold text-slate-700">Availability Last Updated</dt>
          <dd className="text-slate-600">{formatDate(p.availability_updated_at)}</dd>
        </div>
        <div className="flex justify-between py-3">
          <dt className="font-semibold text-slate-700">Admin Approval Status</dt>
          <dd className="font-bold uppercase text-slate-900">{p.approval_status}</dd>
        </div>
        <div className="flex justify-between py-3">
          <dt className="font-semibold text-slate-700">Public Search Visibility</dt>
          <dd className="text-slate-600">
            {p.approval_status === 'approved' && p.is_published
              ? 'Visible in area search'
              : 'Hidden until approved & published'}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          href="/provider/profile/edit"
          className="rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
        >
          Update Availability &amp; Service Areas
        </Link>
        <Link
          href="/dashboard/profile"
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-teal-600"
        >
          Account &amp; Avatar Settings
        </Link>
      </div>
    </div>
  );
}
