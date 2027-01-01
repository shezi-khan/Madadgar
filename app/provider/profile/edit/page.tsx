import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { getActiveCategories } from '@/lib/data/queries';
import { createClient } from '@/lib/supabase/server';
import { ProviderProfileForm } from '@/components/forms/provider-profile-form';
import type { ProviderServiceArea } from '@/types/database';

export const metadata: Metadata = {
  title: 'Edit Provider Profile & Service Areas',
};

export default async function ProviderProfileEditPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/provider/profile/edit');
  if (!ctx.providerProfile) {
    redirect('/provider/onboarding');
  }

  const supabase = await createClient();
  const [categories, catLinksRes, areasRes] = await Promise.all([
    getActiveCategories(),
    supabase
      ? supabase
          .from('provider_categories')
          .select('category_id')
          .eq('provider_id', ctx.providerProfile.id)
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from('provider_service_areas')
          .select('*')
          .eq('provider_id', ctx.providerProfile.id)
      : Promise.resolve({ data: [] }),
  ]);

  const initialCategoryIds = (catLinksRes.data ?? []).map(
    (r: { category_id: string }) => r.category_id
  );

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">
        Edit Professional Profile &amp; Service Localities
      </h2>
      <ProviderProfileForm
        categories={categories}
        initialProvider={ctx.providerProfile}
        initialCategoryIds={initialCategoryIds}
        initialAreas={(areasRes.data as ProviderServiceArea[] | null) ?? []}
        defaultDisplayName={ctx.profile.full_name}
      />
    </div>
  );
}
