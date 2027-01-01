import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">404 Not Found</p>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Page not found</h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          The page or provider profile you requested could not be found or is not currently
          published.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/search"
            className="rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
          >
            Search Providers
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-teal-600"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
