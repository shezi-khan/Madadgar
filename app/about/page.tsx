import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, ShieldCheck, Star } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Madadgar',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">About Madadgar</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Madadgar is a location-based home and technical services marketplace built to help
          households find independent local technicians they can evaluate with real evidence rather
          than word-of-mouth guesswork.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <MapPin className="h-5 w-5 text-teal-700" />
          <h2 className="mt-2.5 text-sm font-bold text-slate-900">Area-First Discovery</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Search by city and sector/locality — ideal when you move into a new neighbourhood and do
            not yet have trusted technician contacts.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Star className="h-5 w-5 text-amber-500" />
          <h2 className="mt-2.5 text-sm font-bold text-slate-900">Evidence-Based Ratings</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Every review is linked to a confirmed completed job on Madadgar, preventing anonymous
            star inflation.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <ShieldCheck className="h-5 w-5 text-teal-700" />
          <h2 className="mt-2.5 text-sm font-bold text-slate-900">Worker Independence</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Skilled tradespeople control their categories, service areas, availability, and work
            portfolio while building a lasting reputation.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Get Started</h2>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/search"
            className="rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Find Nearby Workers
          </Link>
          <Link
            href="/register?role=provider"
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:border-teal-600"
          >
            Join as a Service Provider
          </Link>
        </div>
      </div>
    </div>
  );
}
