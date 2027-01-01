import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import { getActiveCategories, searchProvidersFromDb } from '@/lib/data/queries';
import { AreaSearchBar } from '@/components/providers/area-search-bar';
import { ProviderCard } from '@/components/providers/provider-card';
import { CategoryIcon } from '@/components/ui/category-icon';

export default async function HomePage() {
  const [categories, featuredResult] = await Promise.all([
    getActiveCategories(),
    searchProvidersFromDb({ sort: 'recommended', limit: 6 }),
  ]);

  return (
    <div>
      {/* Hero Section: Area-Based Discovery Priority */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-teal-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 px-3.5 py-1 text-xs font-semibold text-teal-300 ring-1 ring-teal-400/30">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Area-Verified Discovery &amp; Transparent Worker Trust
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
              Find reliable local technicians who genuinely serve your area.
            </h1>
            <p className="mt-4 text-base text-slate-300 sm:text-lg leading-relaxed">
              New to the neighbourhood or facing an urgent home repair? Search electricians,
              plumbers, AC mechanics, and solar technicians by exact locality — and evaluate real
              completed jobs, portfolio photos, and verified customer reviews.
            </p>
          </div>

          <div className="mt-8 text-slate-900">
            <AreaSearchBar categories={categories} compact />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Popular localities:</span>
            {[
              { city: 'Islamabad', locality: 'F-10' },
              { city: 'Islamabad', locality: 'G-11' },
              { city: 'Rawalpindi', locality: 'Satellite Town' },
              { city: 'Lahore', locality: 'Johar Town' },
              { city: 'Karachi', locality: 'Gulshan-e-Iqbal' },
            ].map((item) => (
              <Link
                key={`${item.city}-${item.locality}`}
                href={`/search?city=${encodeURIComponent(item.city)}&locality=${encodeURIComponent(
                  item.locality
                )}`}
                className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 transition"
              >
                {item.locality}, {item.city}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Active Service Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Browse Technical &amp; Home Services
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose a category to filter approved workers serving your city and locality.
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            <span>All categories</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/services/${cat.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-600 hover:shadow-md"
              >
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white">
                    <CategoryIcon icon={cat.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-teal-700">
                    {cat.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{cat.description}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                  Find providers <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            Service categories will appear here as soon as the database migration is active.
          </div>
        )}
      </section>

      {/* Why Madadgar: Two Core Pillars */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Built for Neighbourhood Trust — Not Unexplained Stars
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Madadgar focuses on two practical guarantees for every household and independent
              technician.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <MapPin className="h-6 w-6 text-teal-700" aria-hidden="true" />
              <h3 className="mt-3 text-base font-bold text-slate-900">
                1. Genuine Service-Area Matching
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Workers declare the exact localities and radius they travel to. Distances are shown
                only when calculated from real coordinates; locality matches are transparently
                labeled <strong>Serves this area</strong>.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <Star className="h-6 w-6 text-amber-500" aria-hidden="true" />
              <h3 className="mt-3 text-base font-bold text-slate-900">
                2. Completed-Job Verified Reviews
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Reviews cannot be posted anonymously or without work evidence. Only the customer on
                a confirmed completed Madadgar request can submit one rating for that job.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <ShieldCheck className="h-6 w-6 text-teal-700" aria-hidden="true" />
              <h3 className="mt-3 text-base font-bold text-slate-900">
                3. Privacy &amp; Honest Status Labels
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Private home addresses and phone numbers are never exposed publicly. Approval badges
                clearly explain admin profile review without making false licensing claims.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Approved Providers (Real Database Data Only) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Approved Service Providers
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Live profiles from our database — inspect completed jobs, portfolios, and declared
              localities.
            </p>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            <span>Search by area</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredResult.providers.length > 0 ? (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredResult.providers.map((provider) => (
              <ProviderCard key={provider.id} provider={provider} />
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Wrench className="mx-auto h-8 w-8 text-teal-700" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-slate-900">
              No approved provider profiles published yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-slate-600">
              Madadgar never displays fake or placeholder worker profiles. Independent technicians
              can register, configure their localities, upload work photos, and appear here once
              approved.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/register?role=provider"
                className="rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Register as a Service Provider
              </Link>
              <Link
                href="/how-it-works"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-slate-300"
              >
                Learn How Approval Works
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* How it works + Worker CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-slate-900 p-8 text-white sm:p-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold sm:text-3xl">
              Are you a skilled electrician, plumber, AC mechanic, or technician?
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Create your professional Madadgar profile, list the exact neighbourhoods you cover,
              showcase photographs of real completed jobs, and earn verified ratings from satisfied
              local customers.
            </p>
            <ul className="mt-4 flex flex-wrap gap-4 text-xs text-teal-300">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Free profile setup
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Control your service areas &amp; availability
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Private home address stays protected
              </li>
            </ul>
          </div>

          <div className="mt-6 shrink-0 lg:mt-0">
            <Link
              href="/register?role=provider"
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-md transition hover:bg-amber-400"
            >
              <span>Join as a Service Provider</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
