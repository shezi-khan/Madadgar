import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getActiveCategories,
  getCategoryBySlug,
  searchProvidersFromDb,
} from '@/lib/data/queries';
import { AreaSearchBar } from '@/components/providers/area-search-bar';
import { ProviderCard } from '@/components/providers/provider-card';
import { CategoryIcon } from '@/components/ui/category-icon';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  return {
    title: category ? `${category.name} Services` : 'Service Category',
    description: category?.description ?? 'Find trusted local technical service providers.',
  };
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ city?: string; locality?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [category, allCategories, searchRes] = await Promise.all([
    getCategoryBySlug(slug),
    getActiveCategories(),
    searchProvidersFromDb({
      category: slug,
      city: sp.city,
      locality: sp.locality,
      sort: 'recommended',
      limit: 18,
    }),
  ]);

  if (!category) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white">
            <CategoryIcon icon={category.icon} className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{category.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{category.description}</p>
          </div>
        </div>

        <div className="mt-6">
          <AreaSearchBar
            categories={allCategories}
            initialValues={{
              category: category.slug,
              city: sp.city,
              locality: sp.locality,
            }}
          />
        </div>
      </div>

      {searchRes.providers.length > 0 ? (
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Showing {searchRes.providers.length} of {searchRes.totalCount} approved{' '}
            {category.name.toLowerCase()} providers
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {searchRes.providers.map((provider) => (
              <ProviderCard key={provider.id} provider={provider} />
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-bold text-slate-900">
            No approved {category.name} providers matched this filter yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600">
            Try clearing the locality filter to browse city-wide providers, or register if you offer{' '}
            {category.name} services in your area.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href={`/search?category=${encodeURIComponent(category.slug)}`}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Search All Areas
            </Link>
            <Link
              href="/register?role=provider"
              className="rounded-xl border border-teal-300 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-900"
            >
              Join as {category.name}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
