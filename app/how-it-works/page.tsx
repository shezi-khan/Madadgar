import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'How Madadgar Works',
};

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 space-y-12">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          How Madadgar Works
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Clear, step-by-step workflows for customers seeking reliable home repairs and technicians
          growing their local client base.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">For Customers</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '1. Select Category & Area',
              desc: 'Pick the service category and select your city and locality manually or enable optional GPS distance search.',
            },
            {
              step: '2. Inspect Trust & Portfolio',
              desc: 'Check completed job counts, real work photos, declared service areas, and written verified reviews.',
            },
            {
              step: '3. Submit Request & Photos',
              desc: 'Describe your task, set a preferred date/window, and attach up to 5 private problem photographs.',
            },
            {
              step: '4. Confirm & Rate',
              desc: 'Track status updates, confirm completion once satisfied with the finished repair, and submit one verified review.',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-teal-800">{item.step}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">For Service Providers (Workers)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '1. Register & Verify Email',
              desc: 'Create your account and verify your email address.',
            },
            {
              step: '2. Configure Localities',
              desc: 'Select your trade categories, primary city/locality, additional sectors served, and radius.',
            },
            {
              step: '3. Upload Work Evidence',
              desc: 'Add genuine photographs of past installations or repairs and submit for admin listing review.',
            },
            {
              step: '4. Manage Jobs & Grow',
              desc: 'Accept requests in your area, update status progress, and build verified customer ratings.',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">{item.step}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/search"
          className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
        >
          Search Providers Now
        </Link>
        <Link
          href="/register?role=provider"
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Become a Provider
        </Link>
      </div>
    </div>
  );
}
