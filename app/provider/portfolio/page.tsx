import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { PortfolioManager } from '@/components/forms/portfolio-manager';
import type { ProviderPortfolioItem } from '@/types/database';

export const metadata: Metadata = {
  title: 'Provider Work Portfolio',
};

export default async function ProviderPortfolioPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/provider/portfolio');
  if (!ctx.providerProfile) {
    redirect('/provider/onboarding');
  }

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from('provider_portfolio')
        .select('*')
        .eq('provider_id', ctx.providerProfile.id)
        .order('created_at', { ascending: false })
    : { data: [] };

  const rawItems = (data as ProviderPortfolioItem[] | null) ?? [];
  const storageClient = createAdminClient() ?? supabase;
  let items = rawItems;

  if (storageClient && rawItems.length > 0) {
    const paths = rawItems.map((i) => i.image_path);
    const { data: signed } = await storageClient.storage
      .from('provider-portfolio')
      .createSignedUrls(paths, 3600);

    const urlByPath = new Map<string, string>();
    if (Array.isArray(signed)) {
      for (const s of signed) {
        if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
      }
    }
    items = rawItems.map((i) => ({
      ...i,
      image_url: urlByPath.get(i.image_path) ?? null,
    }));
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Work Portfolio Gallery</h2>
      <PortfolioManager initialItems={items} />
    </div>
  );
}
