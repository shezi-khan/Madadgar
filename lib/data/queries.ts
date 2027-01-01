import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  ProviderPortfolioItem,
  ProviderProfile,
  ProviderSearchResult,
  ProviderServiceArea,
  Review,
  ServiceCategory,
} from '@/types/database';

export const getActiveCategories = cache(async (): Promise<ServiceCategory[]> => {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('service_categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error || !data) return [];
  return data as ServiceCategory[];
});

export const getCategoryBySlug = cache(async (slug: string): Promise<ServiceCategory | null> => {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('service_categories')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data) return null;
  return data as ServiceCategory;
});

export interface SearchProvidersInput {
  category?: string;
  city?: string;
  locality?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  minRating?: number;
  availability?: 'all' | 'available' | 'busy';
  q?: string;
  sort?: 'recommended' | 'nearest' | 'highest_rated' | 'most_reviewed' | 'recently_active';
  page?: number;
  limit?: number;
}

export async function searchProvidersFromDb(input: SearchProvidersInput): Promise<{
  providers: ProviderSearchResult[];
  totalCount: number;
  page: number;
  limit: number;
  configured: boolean;
}> {
  const supabase = await createClient();
  const page = Math.max(1, input.page ?? 1);
  const limit = Math.min(24, Math.max(1, input.limit ?? 12));

  if (!supabase) {
    return { providers: [], totalCount: 0, page, limit, configured: false };
  }

  const offset = (page - 1) * limit;

  const { data, error } = await supabase.rpc('search_providers', {
    p_category_slug: input.category || null,
    p_city: input.city || null,
    p_locality: input.locality || null,
    p_lat: typeof input.lat === 'number' && !Number.isNaN(input.lat) ? input.lat : null,
    p_lng: typeof input.lng === 'number' && !Number.isNaN(input.lng) ? input.lng : null,
    p_radius_km: input.radius ?? 15,
    p_min_rating: input.minRating ?? 0,
    p_availability: input.availability ?? 'all',
    p_query: input.q || null,
    p_sort: input.sort ?? 'recommended',
    p_limit: limit,
    p_offset: offset,
  });

  if (error || !Array.isArray(data)) {
    return { providers: [], totalCount: 0, page, limit, configured: true };
  }

  const providers = data as ProviderSearchResult[];
  const totalCount = providers.length > 0 ? Number(providers[0].total_count ?? providers.length) : 0;

  return {
    providers,
    totalCount,
    page,
    limit,
    configured: true,
  };
}

export interface PublicProviderFullDetail {
  provider: ProviderProfile;
  categories: ServiceCategory[];
  serviceAreas: ProviderServiceArea[];
  portfolio: ProviderPortfolioItem[];
  reviews: Review[];
  isSavedByViewer: boolean;
}

export async function getPublicProviderDetail(
  providerId: string,
  viewerUserId?: string | null
): Promise<PublicProviderFullDetail | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data: providerData, error: providerError } = await supabase
    .from('provider_profiles')
    .select('*')
    .eq('id', providerId)
    .maybeSingle();

  if (providerError || !providerData) return null;
  const provider = providerData as ProviderProfile;

  const [catJoinRes, areasRes, portfolioRes, reviewsRes, savedRes] = await Promise.all([
    supabase
      .from('provider_categories')
      .select('category_id, service_categories(*)')
      .eq('provider_id', provider.id),
    supabase
      .from('provider_service_areas')
      .select('*')
      .eq('provider_id', provider.id)
      .order('is_primary', { ascending: false })
      .order('city', { ascending: true }),
    supabase
      .from('provider_portfolio')
      .select('*')
      .eq('provider_id', provider.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('reviews')
      .select('*, service_categories(name)')
      .eq('provider_id', provider.id)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
      .limit(30),
    viewerUserId
      ? supabase
          .from('saved_providers')
          .select('provider_id')
          .eq('customer_id', viewerUserId)
          .eq('provider_id', provider.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const categories: ServiceCategory[] = [];
  if (Array.isArray(catJoinRes.data)) {
    for (const row of catJoinRes.data as Array<{
      service_categories: ServiceCategory | ServiceCategory[] | null;
    }>) {
      const cat = Array.isArray(row.service_categories)
        ? row.service_categories[0]
        : row.service_categories;
      if (cat && cat.is_active) {
        categories.push(cat);
      }
    }
  }

  // Generate short-lived signed URLs for portfolio images (from authorized RLS client or admin fallback)
  const rawPortfolio = (portfolioRes.data as ProviderPortfolioItem[] | null) ?? [];
  const storageClient = createAdminClient() ?? supabase;
  let portfolio: ProviderPortfolioItem[] = rawPortfolio;

  if (rawPortfolio.length > 0) {
    const paths = rawPortfolio.map((item) => item.image_path);
    const { data: signedList } = await storageClient.storage
      .from('provider-portfolio')
      .createSignedUrls(paths, 3600);

    const urlByPath = new Map<string, string>();
    if (Array.isArray(signedList)) {
      for (const entry of signedList) {
        if (entry.path && entry.signedUrl) {
          urlByPath.set(entry.path, entry.signedUrl);
        }
      }
    }

    portfolio = rawPortfolio.map((item) => ({
      ...item,
      image_url: urlByPath.get(item.image_path) ?? null,
    }));
  }

  const rawReviews =
    (reviewsRes.data as Array<Review & { service_categories?: { name?: string } | null }> | null) ??
    [];
  const reviews: Review[] = rawReviews.map((r) => ({
    ...r,
    category_name: r.service_categories?.name ?? null,
  }));

  return {
    provider,
    categories,
    serviceAreas: (areasRes.data as ProviderServiceArea[] | null) ?? [],
    portfolio,
    reviews,
    isSavedByViewer: Boolean(savedRes.data),
  };
}
