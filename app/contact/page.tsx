import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, MessageSquare, ShieldAlert } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contact & Support',
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Contact &amp; Support
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Need assistance with a service request, provider onboarding, or trust moderation?
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <Mail className="h-5 w-5 text-teal-700" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Platform Support</h2>
          <p className="mt-1 text-xs text-slate-600">
            For account, profile approval, and general support inquiries:
          </p>
          <p className="mt-3 text-xs font-semibold text-teal-800">support@madadgar.pk</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Disputes &amp; Reports</h2>
          <p className="mt-1 text-xs text-slate-600">
            Open a dispute directly from your Request Detail page or use the Report button on any
            profile or review for immediate admin audit logging.
          </p>
          <Link
            href="/dashboard/requests"
            className="mt-3 inline-block text-xs font-semibold text-teal-700 underline"
          >
            Go to My Requests
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <MessageSquare className="h-5 w-5 text-teal-700" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Madadgar Assistant</h2>
          <p className="mt-1 text-xs text-slate-600">
            Use the floating Madadgar Assistant button in the bottom-right corner for instant help
            choosing a category or preparing job details.
          </p>
        </div>
      </div>
    </div>
  );
}
