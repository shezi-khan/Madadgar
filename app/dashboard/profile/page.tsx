import type { Metadata } from 'next';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { CustomerProfileForm } from '@/components/forms/customer-profile-form';

export const metadata: Metadata = {
  title: 'Profile & Preferences',
};

export default async function CustomerProfilePage() {
  const ctx = await requireAuthenticatedUser('/login?next=/dashboard/profile');

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Profile &amp; Default Locality</h2>
      <CustomerProfileForm profile={ctx.profile} emailVerified={ctx.emailVerified} />
    </div>
  );
}
