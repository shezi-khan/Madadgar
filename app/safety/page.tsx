import type { Metadata } from 'next';
import { AlertTriangle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Safety, Privacy & Verification Labels',
};

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Trust, Safety &amp; Honest Verification
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Understand what Madadgar verification labels mean, how your privacy is protected, and how
          to report concerns.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-teal-700" />
          What Our Profile Labels Mean
        </h2>
        <div className="space-y-3 text-xs leading-relaxed text-slate-700">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
            <p>
              <strong>Email verified:</strong> The account holder confirmed ownership of their
              registered email address.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
            <p>
              <strong>Madadgar profile approved:</strong> A platform administrator reviewed the
              provider’s profile details, categories, and portfolio for listing quality. It is{' '}
              <strong>not</strong> a government trade license, engineering certification, or police
              background check.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 text-xs leading-relaxed text-slate-700">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Lock className="h-5 w-5 text-teal-700" />
          Address &amp; Phone Privacy
        </h2>
        <p>
          Madadgar never publishes a provider’s or customer’s exact private home address or personal
          phone number on public pages. Providers share only their general locality, optional public
          landmark, and service radius. Customer job photographs are stored in private storage
          accessible only to the customer, the assigned provider, and authorized administrators.
        </p>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-3 text-xs leading-relaxed text-amber-950">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-700" />
          Hazardous Electrical, Gas, Solar &amp; Structural Work
        </h2>
        <p>
          Do not attempt high-voltage electrical, gas line, refrigerant, or structural repairs
          yourself based on online troubleshooting or AI guidance. Always turn off main breakers or
          gas valves if safe to do so and engage a qualified professional. Use the{' '}
          <strong>Report</strong> button on any profile, request, or review to alert our moderation
          team to unsafe conduct or misleading listings.
        </p>
      </section>
    </div>
  );
}
