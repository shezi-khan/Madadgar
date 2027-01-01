import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { getPublicProviderDetail, getActiveCategories } from '@/lib/data/queries';
import { getCurrentUserContext } from '@/lib/auth/session';
import {
  calculateProfileCompleteness,
  getHonestTrustBadges,
} from '@/lib/permissions/trust';
import { formatCurrency, formatDate, formatMemberSince } from '@/lib/utils';
import {
  ReportModalButton,
  SaveProviderButton,
} from '@/components/providers/save-provider-button';
import { CreateRequestForm } from '@/components/requests/create-request-form';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const detail = await getPublicProviderDetail(id);
  if (!detail) return { title: 'Provider Profile' };
  return {
    title: `${detail.provider.display_name} — ${detail.provider.city}`,
    description: detail.provider.headline,
  };
}

export default async function ProviderProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await getCurrentUserContext();

  const [detail, allCategories] = await Promise.all([
    getPublicProviderDetail(id, viewer.userId),
    getActiveCategories(),
  ]);

  if (!detail) {
    notFound();
  }

  const { provider, categories, serviceAreas, portfolio, reviews, isSavedByViewer } = detail;

  const isOwner = Boolean(viewer.userId && viewer.userId === provider.user_id);
  const isAdmin = viewer.profile?.role === 'admin';

  if (
    (provider.approval_status !== 'approved' || !provider.is_published) &&
    !isOwner &&
    !isAdmin
  ) {
    notFound();
  }

  const badges = getHonestTrustBadges({
    emailVerified: provider.email_verified,
    approvalStatus: provider.approval_status,
  });

  const completeness = calculateProfileCompleteness({
    headline: provider.headline,
    bio: provider.bio,
    yearsExperience: provider.years_experience,
    skillsCount: provider.skills.length,
    categoriesCount: categories.length,
    serviceAreasCount: Math.max(1, serviceAreas.length),
    portfolioCount: portfolio.length,
    workingHours: provider.working_hours,
    emailVerified: provider.email_verified,
  });

  const formattedPrice = formatCurrency(provider.indicative_price, provider.currency);
  const requestCategories = categories.length > 0 ? categories : allCategories;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {provider.approval_status !== 'approved' || !provider.is_published ? (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <strong>Preview notice:</strong> This profile is currently{' '}
          <span className="font-semibold uppercase">{provider.approval_status}</span>
          {!provider.is_published ? ' (unpublished)' : ''} and is visible only to you and Madadgar
          administrators until approved and published.
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left 8 Columns: Profile, Trust Panel, Areas, Portfolio, Verified Reviews */}
        <div className="lg:col-span-8 space-y-6">
          {/* Header Card */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                {provider.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={provider.avatar_url}
                    alt={provider.display_name}
                    className="h-16 w-16 rounded-2xl object-cover border border-slate-200 sm:h-20 sm:w-20"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-2xl font-bold text-white sm:h-20 sm:w-20">
                    {provider.display_name.slice(0, 1).toUpperCase()}
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      {provider.display_name}
                    </h1>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        provider.availability_status === 'available'
                          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                          : provider.availability_status === 'busy'
                            ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {provider.availability_status === 'available'
                        ? 'Available'
                        : provider.availability_status === 'busy'
                          ? 'Busy'
                          : 'Unavailable'}
                    </span>
                  </div>

                  <p className="mt-1 text-sm font-medium text-slate-700">{provider.headline}</p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {categories.map((c) => (
                      <span
                        key={c.id}
                        className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900"
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SaveProviderButton
                  providerId={provider.id}
                  initialSaved={isSavedByViewer}
                  isAuthenticated={Boolean(viewer.userId)}
                />
                <ReportModalButton
                  providerId={provider.id}
                  isAuthenticated={Boolean(viewer.userId)}
                  label="Report"
                />
              </div>
            </div>

            <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {provider.bio}
            </p>

            {/* Skills & Operational Details */}
            <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-900 block">Experience</span>
                <span>{provider.years_experience} years practical trade work</span>
              </div>
              <div>
                <span className="font-semibold text-slate-900 block">Indicative Pricing</span>
                <span>{formattedPrice ? `Starting around ${formattedPrice}` : 'On inspection'}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-900 block">Working Hours</span>
                <span>{provider.working_hours || 'Flexible daytime hours'}</span>
              </div>
            </div>

            {provider.skills.length > 0 ? (
              <div className="mt-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Trade Skills
                </h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {provider.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {/* Priority 9.2: Transparent Worker Trust Panel */}
          <section
            aria-label="Worker Trust and Evidence Summary"
            className="rounded-3xl border border-teal-200 bg-gradient-to-br from-white to-teal-50/40 p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
                Madadgar Worker Trust Profile
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Every metric below is derived directly from confirmed completed jobs and verified
                customer reviews on Madadgar.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Customer Rating
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <Star
                    className={`h-4 w-4 ${
                      provider.review_count > 0
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                  {provider.review_count > 0 ? (
                    <span className="text-xl font-extrabold text-slate-900">
                      {Number(provider.average_rating).toFixed(1)}
                      <span className="text-xs font-normal text-slate-500">/5</span>
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-slate-600">No rating yet</span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {provider.review_count} eligible{' '}
                  {provider.review_count === 1 ? 'review' : 'reviews'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Completed Jobs
                </span>
                <div className="mt-1 flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-teal-700" />
                  <span className="text-xl font-extrabold text-slate-900">
                    {provider.completed_jobs_count}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">Customer-confirmed on Madadgar</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Provider Since
                </span>
                <div className="mt-1 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-teal-700" />
                  <span className="text-sm font-bold text-slate-900">
                    {formatMemberSince(provider.created_at)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Status updated {formatDate(provider.availability_updated_at)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Profile Evidence
                </span>
                <div className="mt-1 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-700" />
                  <span className="text-xl font-extrabold text-slate-900">
                    {completeness.percentage}%
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {portfolio.length} work {portfolio.length === 1 ? 'photo' : 'photos'} uploaded
                </p>
              </div>
            </div>

            {/* Honest Verification Explanations */}
            <div className="space-y-2.5">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
                  <div>
                    <strong className="font-bold text-slate-900">{badge.label}:</strong>{' '}
                    <span className="text-slate-600">{badge.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Declared Service Areas */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-teal-700" aria-hidden="true" />
              Declared Service Localities
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Primary base: <strong>{provider.locality}, {provider.city}</strong>
              {provider.nearby_landmark ? ` (${provider.nearby_landmark})` : ''} • Coverage radius:{' '}
              <strong>{provider.service_radius_km} km</strong>. Exact private home addresses are
              never stored publicly.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {serviceAreas.length > 0 ? (
                serviceAreas.map((area) => (
                  <span
                    key={area.id}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                      area.is_primary
                        ? 'border-teal-300 bg-teal-50 text-teal-950'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5 text-teal-700" />
                    {area.locality}, {area.city} ({area.service_radius_km} km)
                  </span>
                ))
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-950">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" />
                  {provider.locality}, {provider.city} ({provider.service_radius_km} km)
                </span>
              )}
            </div>
          </section>

          {/* Portfolio Gallery */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-teal-700" aria-hidden="true" />
              Work Portfolio ({portfolio.length})
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Photographs of completed installations and repairs uploaded by this provider.
            </p>

            {portfolio.length > 0 ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {portfolio.map((item) => (
                  <figure
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
                  >
                    {item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image_url}
                        alt={item.caption || `${provider.display_name} work sample`}
                        className="h-44 w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-44 items-center justify-center text-xs text-slate-400">
                        Image preview unavailable
                      </div>
                    )}
                    {item.caption ? (
                      <figcaption className="p-2.5 text-xs text-slate-700">
                        {item.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No portfolio photographs uploaded yet.
              </p>
            )}
          </section>

          {/* Verified Customer Reviews */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Verified Customer Reviews ({reviews.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Every review is tied to a unique completed Madadgar service request.
                </p>
              </div>
            </div>

            {reviews.length > 0 ? (
              <div className="mt-5 divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <article key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {rev.reviewer_name}
                        </span>
                        {rev.category_name ? (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                            {rev.category_name}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`Rated ${rev.rating} out of 5 stars`}
                        >
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`h-3.5 w-3.5 ${
                                idx < rev.rating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(rev.created_at)}
                        </span>
                      </div>
                    </div>

                    {rev.comment ? (
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">{rev.comment}</p>
                    ) : (
                      <p className="mt-1.5 text-xs italic text-slate-400">
                        Confirmed completion without written comment.
                      </p>
                    )}

                    <div className="mt-2">
                      <ReportModalButton
                        reviewId={rev.id}
                        providerId={provider.id}
                        isAuthenticated={Boolean(viewer.userId)}
                        label="Flag review"
                      />
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No customer reviews yet. Reviews appear automatically once customers confirm
                completed jobs.
              </div>
            )}
          </section>
        </div>

        {/* Right 4 Columns: Sticky Service Request Action Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            <CreateRequestForm
              providerId={provider.id}
              providerName={provider.display_name}
              categories={requestCategories}
              defaultCity={viewer.profile?.city || provider.city}
              defaultLocality={viewer.profile?.locality || provider.locality}
              isAuthenticated={Boolean(viewer.userId)}
              isOwnProfile={isOwner}
            />

            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600 space-y-1.5">
              <p className="font-semibold text-slate-900">Safety &amp; Transparency Reminder</p>
              <p>
                Confirm scope and charges with the provider before work starts. Only mark a job
                completed after inspecting the finished repair.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
