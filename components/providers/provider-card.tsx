import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { ProviderSearchResult } from '@/types/database';
import { formatCurrency, formatDate } from '@/lib/utils';

export function ProviderCard({ provider }: { provider: ProviderSearchResult }) {
  const hasReviews = provider.review_count > 0;
  const formattedFee = formatCurrency(provider.indicative_price, provider.currency);
  const hasRealDistance =
    typeof provider.distance_km === 'number' && !Number.isNaN(provider.distance_km);

  const matchBadgeLabel =
    provider.match_type === 'nearby_and_locality'
      ? 'Serves your locality • Nearby'
      : provider.match_type === 'exact_locality'
        ? 'Serves this area'
        : provider.match_type === 'within_radius'
          ? 'Within service radius'
          : provider.match_type === 'city_match'
            ? `Serves ${provider.city}`
            : null;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-600/60 hover:shadow-md">
      <div>
        {/* Top Row: Avatar, Name, Availability */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {provider.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={provider.avatar_url}
                alt={provider.display_name}
                className="h-12 w-12 rounded-2xl object-cover border border-slate-200"
                loading="lazy"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-base font-bold text-white">
                {provider.display_name.slice(0, 1).toUpperCase()}
              </div>
            )}

            <div>
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                <Link
                  href={`/providers/${provider.id}`}
                  className="hover:text-teal-700 focus-visible:underline"
                >
                  {provider.display_name}
                </Link>
              </h3>
              <p className="text-xs font-medium text-teal-800">
                {provider.category_names[0] || 'Technical Specialist'}
                {provider.category_names.length > 1
                  ? ` +${provider.category_names.length - 1} more`
                  : ''}
              </p>
            </div>
          </div>

          <span
            title={`Availability updated ${formatDate(provider.availability_updated_at)}`}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              provider.availability_status === 'available'
                ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                : provider.availability_status === 'busy'
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                provider.availability_status === 'available'
                  ? 'bg-emerald-600'
                  : provider.availability_status === 'busy'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
              }`}
            />
            {provider.availability_status === 'available'
              ? 'Available'
              : provider.availability_status === 'busy'
                ? 'Busy'
                : 'Unavailable'}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {provider.headline}
        </p>

        {/* Area & Distance Transparency */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          {hasRealDistance ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-900">
              <Navigation className="h-3 w-3 text-teal-700" aria-hidden="true" />
              {provider.distance_km!.toFixed(1)} km away
            </span>
          ) : null}

          {matchBadgeLabel ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800">
              <CheckCircle2 className="h-3 w-3 text-teal-700" aria-hidden="true" />
              {matchBadgeLabel}
            </span>
          ) : null}
        </div>

        <div className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
          <span className="line-clamp-1">
            Areas: {provider.matched_areas?.slice(0, 3).join(' • ') || `${provider.locality}, ${provider.city}`}
          </span>
        </div>

        {/* Trust Metrics: Verified Reviews + Completed Madadgar Jobs */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-xs">
          <div className="flex items-center gap-1.5">
            <Star
              className={`h-4 w-4 shrink-0 ${
                hasReviews ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
              }`}
              aria-hidden="true"
            />
            {hasReviews ? (
              <span className="font-semibold text-slate-900">
                {Number(provider.average_rating).toFixed(1)}/5{' '}
                <span className="font-normal text-slate-500">
                  ({provider.review_count} {provider.review_count === 1 ? 'review' : 'reviews'})
                </span>
              </span>
            ) : (
              <span className="text-slate-500">No reviews yet</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-slate-700">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-slate-900">
                {provider.completed_jobs_count}
              </strong>{' '}
              completed {provider.completed_jobs_count === 1 ? 'job' : 'jobs'}
            </span>
          </div>
        </div>

        {/* Honest Approval Label */}
        {provider.approval_status === 'approved' ? (
          <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span
              title="Reviewed by Madadgar admin for platform listing (not a government license or certification)"
              className="inline-flex items-center gap-1 font-medium text-teal-800"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Madadgar profile approved
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {provider.years_experience} yr exp
            </span>
          </div>
        ) : null}
      </div>

      {/* Footer CTA */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
        <div className="text-xs text-slate-600">
          {formattedFee ? (
            <span>
              From <strong className="font-semibold text-slate-900">{formattedFee}</strong>
            </span>
          ) : (
            <span>Quote on inspection</span>
          )}
        </div>

        <Link
          href={`/providers/${provider.id}`}
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
        >
          Inspect Trust &amp; Portfolio
        </Link>
      </div>
    </article>
  );
}
