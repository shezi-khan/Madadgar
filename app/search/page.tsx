import type { Metadata } from 'next';
import Link from 'next/link';
import { Compass, MapPin } from 'lucide-react';
import { getActiveCategories, searchProvidersFromDb } from '@/lib/data/queries';
import { providerSearchQuerySchema } from '@/lib/validation/schemas';
import { AreaSearchBar } from '@/components/providers/area-search-bar';
import { ProviderCard } from '@/components/providers/provider-card';

export const metadata: Metadata = {
  title: 'Find Nearby Service Providers',
  description:
    'Search approved technicians by category, city, locality, distance radius, availability, and verified customer rating.',
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawSp = await searchParams;
  const flatParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawSp)) {
    if (typeof v === 'string') flatParams[k] = v;
  }

  const parsed = providerSearchQuerySchema.safeParse(flatParams);
  const filters = parsed.success
    ? parsed.data
    : {
        radius: 15,
        minRating: 0,
        availability: 'all' as const,
        sort: 'recommended' as const,
        page: 1,
        limit: 12,
      };

  const [categories, result] = await Promise.all([
    getActiveCategories(),
    searchProvidersFromDb(filters),
  ]);

  const totalPages = Math.max(1, Math.ceil(result.totalCount / result.limit));

  function buildPageHref(targetPage: number): string {
    const qs = new URLSearchParams(flatParams);
    qs.set('page', String(targetPage));
    return `/search?${qs.toString()}`;
  }

  function buildExpandedSearchHref(opts: { clearLocality?: boolean; widerRadius?: number }): string {
    const qs = new URLSearchParams(flatParams);
    qs.delete('page');
    if (opts.clearLocality) qs.delete('locality');
    if (opts.widerRadius) qs.set('radius', String(opts.widerRadius));
    return `/search?${qs.toString()}`;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Find Trusted Workers in Your Area
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select your city and locality manually or enable optional GPS distance matching. Only
          admin-approved, published providers appear in results.
        </p>
      </div>

      <AreaSearchBar categories={categories} initialValues={filters} />

      {/* Active search summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-900">
            {result.totalCount} {result.totalCount === 1 ? 'provider' : 'providers'} found
          </span>
          {filters.city ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-teal-900 font-medium">
              <MapPin className="h-3 w-3" />
              {filters.locality ? `${filters.locality}, ${filters.city}` : filters.city}
            </span>
          ) : null}
          {filters.lat !== undefined && filters.lng !== undefined ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-900 font-medium">
              <Compass className="h-3 w-3" />
              Within {filters.radius} km radius
            </span>
          ) : null}
        </div>
        <span>
          Distances appear only when calculated from verified coordinates; text area matches show{' '}
          <strong>Serves this area</strong>.
        </span>
      </div>

      {result.providers.length > 0 ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.providers.map((provider) => (
              <ProviderCard key={provider.id} provider={provider} />
            ))}
          </div>

          {totalPages > 1 ? (
            <nav
              aria-label="Search results pagination"
              className="flex items-center justify-center gap-3 pt-4"
            >
              {result.page > 1 ? (
                <Link
                  href={buildPageHref(result.page - 1)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-teal-600"
                >
                  Previous
                </Link>
              ) : null}
              <span className="text-xs font-medium text-slate-600">
                Page {result.page} of {totalPages}
              </span>
              {result.page < totalPages ? (
                <Link
                  href={buildPageHref(result.page + 1)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-teal-600"
                >
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-slate-900">
            No matching providers in this exact area yet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-600">
            Madadgar only returns providers who genuinely declared your locality or fall within both
            their declared service radius and your search radius. Try expanding your radius or
            searching across the entire city.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {filters.locality ? (
              <Link
                href={buildExpandedSearchHref({ clearLocality: true })}
                className="rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Search All of {filters.city || 'City'}
              </Link>
            ) : null}
            {filters.radius < 40 ? (
              <Link
                href={buildExpandedSearchHref({ widerRadius: 40 })}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:border-teal-600"
              >
                Expand Radius to 40 km
              </Link>
            ) : null}
            <Link
              href="/search"
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Reset All Filters
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
