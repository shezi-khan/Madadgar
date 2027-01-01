import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { getActiveCategories } from '@/lib/data/queries';
import { ProviderProfileForm } from '@/components/forms/provider-profile-form';

export const metadata: Metadata = {
  title: 'Join as a Service Provider',
};

export default async function ProviderOnboardingPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/provider/onboarding');
  if (ctx.providerProfile) {
    redirect('/provider/dashboard');
  }

  const categories = await getActiveCategories();

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-teal-200 bg-teal-50/70 p-6">
        <h2 className="text-xl font-extrabold text-slate-900">
          Create Your Madadgar Service Provider Profile
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-700">
          Declare the categories and exact localities you genuinely serve, set your coverage radius,
          and submit your profile for admin listing review. Your exact home address and private phone
          number are never shown publicly.
        </p>
      </div>

      <ProviderProfileForm
        categories={categories}
        initialProvider={null}
        defaultDisplayName={ctx.profile.full_name}
      />
    </div>
  );
}
