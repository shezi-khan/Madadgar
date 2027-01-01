import type { Metadata } from 'next';
import Link from 'next/link';
import { Bookmark, MapPin, Star } from 'lucide-react';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { SaveProviderButton } from '@/components/providers/save-provider-button';

export const metadata: Metadata = {
  title: 'Saved Providers',
};

export default async function SavedProvidersPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/dashboard/saved');
  const supabase = await createClient();

  const { data } = supabase
    ? await supabase
        .from('saved_providers')
        .select(
          'created_at, provider_profiles(id, display_name, headline, city, locality, availability_status, average_rating, review_count, completed_jobs_count, approval_status, is_published)'
        )
        .eq('customer_id', ctx.userId)
        .order('created_at', { ascending: false })
    : { data: [] };

  const savedRows = (data ?? []) as Array<{
    created_at: string;
    provider_profiles:
      | {
          id: string;
          display_name: string;
          headline: string;
          city: string;
          locality: string;
          availability_status: string;
          average_rating: number;
          review_count: number;
          completed_jobs_count: number;
        }
      | Array<{
          id: string;
          display_name: string;
          headline: string;
          city: string;
          locality: string;
          availability_status: string;
          average_rating: number;
          review_count: number;
          completed_jobs_count: number;
        }>
      | null;
  }>;

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-slate-900">Saved Service Providers</h2>

      {savedRows.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {savedRows.map((row) => {
            const p = Array.isArray(row.provider_profiles)
              ? row.provider_profiles[0]
              : row.provider_profiles;
            if (!p) return null;

            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    <Link href={`/providers/${p.id}`} className="hover:text-teal-700">
                      {p.display_name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">{p.headline}</p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-teal-700" />
                    {p.locality}, {p.city}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      {p.review_count > 0
                        ? `${Number(p.average_rating).toFixed(1)} (${p.review_count})`
                        : 'No reviews yet'}
                    </span>
                    <span>• {p.completed_jobs_count} jobs</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <SaveProviderButton providerId={p.id} initialSaved isAuthenticated />
                  <Link
                    href={`/providers/${p.id}`}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    View Profile
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Bookmark className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-xs text-slate-600">
            Save trustworthy providers while browsing so you can quickly request them later.
          </p>
          <Link
            href="/search"
            className="mt-4 inline-block rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Find Providers
          </Link>
        </div>
      )}
    </div>
  );
}
