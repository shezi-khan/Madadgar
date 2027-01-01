import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 space-y-5 text-xs leading-relaxed text-slate-700">
        <h1 className="text-2xl font-extrabold text-slate-900">Terms of Service</h1>
        <p className="text-slate-500">Effective Date: January 1, 2027</p>

        <h2 className="text-sm font-bold text-slate-900">1. Marketplace Role</h2>
        <p>
          Madadgar operates an online marketplace connecting customers with independent service
          providers. Independent providers are responsible for performing technical and home
          services safely, lawfully, and accurately according to agreed terms.
        </p>

        <h2 className="text-sm font-bold text-slate-900">2. Honest Profile &amp; Area Declarations</h2>
        <p>
          Service providers must declare only categories and localities they genuinely serve and
          upload authentic photographs of their own work. Misleading listings, fabricated reviews,
          or attempts to manipulate ratings result in profile suspension.
        </p>

        <h2 className="text-sm font-bold text-slate-900">3. Requests, Cancellations &amp; Disputes</h2>
        <p>
          Customers may cancel a request while it is still pending acceptance. Once accepted or in
          progress, participants must follow Madadgar’s documented status workflow or open a dispute
          for administrative review within 7 days of completion confirmation.
        </p>

        <h2 className="text-sm font-bold text-slate-900">4. Verified Reviews</h2>
        <p>
          Only a customer attached to a confirmed completed service request may submit one factual,
          respectful review for that job. Providers may not review themselves or alter customer
          feedback.
        </p>
      </div>
    </div>
  );
}
