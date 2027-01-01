import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Star } from 'lucide-react';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'My Customer Reviews',
};

export default async function ProviderReviewsPage() {
  const ctx = await requireAuthenticatedUser('/login?next=/provider/reviews');
  if (!ctx.providerProfile) {
    redirect('/provider/onboarding');
  }

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from('reviews')
        .select('*, service_categories(name)')
        .eq('provider_id', ctx.providerProfile.id)
        .eq('is_hidden', false)
        .order('created_at', { ascending: false })
    : { data: [] };

  const reviews = (data ?? []) as Array<{
    id: string;
    reviewer_name: string;
    rating: number;
    comment: string | null;
    created_at: string;
    service_categories: { name?: string } | Array<{ name?: string }> | null;
  }>;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Verified Customer Feedback</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Ratings are read-only and calculated strictly from eligible completed jobs.
          </p>
        </div>
        <div className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
          <span>
            {ctx.providerProfile.review_count > 0
              ? `${Number(ctx.providerProfile.average_rating).toFixed(1)} / 5 (${ctx.providerProfile.review_count})`
              : 'No reviews yet'}
          </span>
        </div>
      </div>

      {reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((rev) => {
            const cat = Array.isArray(rev.service_categories)
              ? rev.service_categories[0]
              : rev.service_categories;
            return (
              <article
                key={rev.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{rev.reviewer_name}</span>
                    {cat?.name ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {cat.name}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-xs text-slate-500">
                    {rev.rating}/5 stars • {formatDate(rev.created_at)}
                  </span>
                </div>
                {rev.comment ? (
                  <p className="text-xs leading-relaxed text-slate-700">{rev.comment}</p>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          Complete assigned service requests and ask customers to confirm completion to earn
          verified reviews.
        </div>
      )}
    </div>
  );
}
