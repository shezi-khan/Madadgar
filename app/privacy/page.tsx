import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 space-y-5 text-xs leading-relaxed text-slate-700">
        <h1 className="text-2xl font-extrabold text-slate-900">Privacy Policy</h1>
        <p className="text-slate-500">Effective Date: January 1, 2027</p>

        <h2 className="text-sm font-bold text-slate-900">1. Information We Collect</h2>
        <p>
          Madadgar collects account registration details (name, email, optional phone number),
          provider service profiles (categories, skills, service localities, approximate coordinates
          when explicitly selected, and portfolio images), and service request records (task
          descriptions, status history, optional problem photos, and verified completion reviews).
        </p>

        <h2 className="text-sm font-bold text-slate-900">2. Location &amp; Address Protection</h2>
        <p>
          Browser geolocation is strictly optional and is never captured silently. Private home
          addresses and personal phone numbers are never displayed on public provider cards or
          public profile pages.
        </p>

        <h2 className="text-sm font-bold text-slate-900">3. File Storage &amp; Access Control</h2>
        <p>
          Customer request photographs are stored in private access-controlled buckets visible only
          to the requesting customer, the assigned service provider, and authorized platform
          administrators.
        </p>

        <h2 className="text-sm font-bold text-slate-900">4. AI Assistant Privacy</h2>
        <p>
          Messages sent to Madadgar Assistant are processed server-side via OpenRouter to generate
          helpful category and platform guidance. Private phone numbers, passwords, authentication
          tokens, and private request photographs are never sent to AI providers. Signed-in users
          may clear their stored AI chat history at any time from the chat panel.
        </p>
      </div>
    </div>
  );
}
