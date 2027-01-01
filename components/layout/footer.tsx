import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold text-slate-900">Madadgar</span>
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              Area-based technical and home services marketplace connecting households with
              independent local workers backed by completed-job evidence and verified reviews.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Discover
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/search" className="hover:text-teal-700">
                  Search by Area
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-teal-700">
                  All Service Categories
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-teal-700">
                  How Madadgar Works
                </Link>
              </li>
              <li>
                <Link href="/provider/onboarding" className="hover:text-teal-700">
                  Join as a Service Provider
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Trust &amp; Support
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/safety" className="hover:text-teal-700">
                  Safety &amp; Verification Labels
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-teal-700">
                  About Madadgar
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-teal-700">
                  Contact &amp; Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Legal &amp; Privacy
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/privacy" className="hover:text-teal-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-teal-700">
                  Terms of Service
                </Link>
              </li>
            </ul>
            <p className="mt-4 text-[11px] text-slate-500">
              Private home addresses and personal phone numbers are never listed publicly.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} Madadgar Marketplace. All rights reserved.</p>
          <p>Independent providers perform services directly; verify on-site safety before work begins.</p>
        </div>
      </div>
    </footer>
  );
}
