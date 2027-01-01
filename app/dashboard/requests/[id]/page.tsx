import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock, MapPin } from 'lucide-react';
import { requireAuthenticatedUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { RequestStatusBadge } from '@/components/requests/status-badge';
import { RequestActionsPanel } from '@/components/requests/request-actions-panel';
import { ReportModalButton } from '@/components/providers/save-provider-button';
import { formatDateTime } from '@/lib/utils';
import type { RequestStatus, Review } from '@/types/database';

export const metadata: Metadata = {
  title: 'Service Request Detail',
};

export default async function CustomerRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireAuthenticatedUser(`/login?next=/dashboard/requests/${id}`);
  const supabase = await createClient();
  if (!supabase) notFound();

  const { data: req } = await supabase
    .from('service_requests')
    .select(
      '*, service_categories(name, slug), provider_profiles(id, display_name, city, locality)'
    )
    .eq('id', id)
    .maybeSingle();

  if (!req || (req.customer_id !== ctx.userId && ctx.profile.role !== 'admin')) {
    notFound();
  }

  const [historyRes, imagesRes, reviewRes] = await Promise.all([
    supabase
      .from('request_status_history')
      .select('*')
      .eq('request_id', id)
      .order('created_at', { ascending: true }),
    supabase
      .from('request_images')
      .select('*')
      .eq('request_id', id)
      .order('created_at', { ascending: true }),
    supabase.from('reviews').select('*').eq('request_id', id).maybeSingle(),
  ]);

  const rawImages = imagesRes.data ?? [];
  const storageClient = createAdminClient() ?? supabase;
  let signedImages: Array<{ id: string; url: string | null }> = [];

  if (rawImages.length > 0) {
    const paths = rawImages.map((img) => img.storage_path as string);
    const { data: signed } = await storageClient.storage
      .from('request-images')
      .createSignedUrls(paths, 3600);

    const urlByPath = new Map<string, string>();
    if (Array.isArray(signed)) {
      for (const entry of signed) {
        if (entry.path && entry.signedUrl) urlByPath.set(entry.path, entry.signedUrl);
      }
    }
    signedImages = rawImages.map((img) => ({
      id: img.id as string,
      url: urlByPath.get(img.storage_path as string) ?? null,
    }));
  }

  const cat = Array.isArray(req.service_categories)
    ? req.service_categories[0]
    : req.service_categories;
  const prov = Array.isArray(req.provider_profiles)
    ? req.provider_profiles[0]
    : req.provider_profiles;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-8 space-y-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-teal-700">
                {cat?.name || 'Technical Service'}
              </span>
              <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">{req.title}</h2>
            </div>
            <RequestStatusBadge
              status={req.status as RequestStatus}
              providerMarkedDone={Boolean(req.provider_completion_marked_at)}
            />
          </div>

          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {req.description}
          </p>

          <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-900 block">Assigned Provider</span>
              {prov?.id ? (
                <Link
                  href={`/providers/${prov.id}`}
                  className="font-semibold text-teal-700 hover:underline"
                >
                  {prov.display_name}
                </Link>
              ) : (
                <span>Assigned Provider</span>
              )}
            </div>
            <div>
              <span className="font-semibold text-slate-900 block">Service Area</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-teal-700" />
                {req.locality}, {req.city}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 block">Preferred Schedule</span>
              <span>
                {req.preferred_date || 'Flexible'} {req.preferred_time ? `• ${req.preferred_time}` : ''}
              </span>
            </div>
          </div>

          {signedImages.length > 0 ? (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Uploaded Job Photographs (Private)
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {signedImages.map((img) =>
                  img.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={img.id}
                      src={img.url}
                      alt="Uploaded problem photograph"
                      className="h-36 w-full rounded-xl border border-slate-200 object-cover"
                    />
                  ) : null
                )}
              </div>
            </div>
          ) : null}

          <div className="border-t border-slate-100 pt-3 flex justify-end">
            <ReportModalButton
              requestId={req.id}
              providerId={req.provider_id}
              isAuthenticated
              label="Report Request Issue"
            />
          </div>
        </section>

        {/* Status Timeline */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">Status History Timeline</h3>
          <ol className="mt-4 space-y-3 border-l-2 border-teal-200 pl-4">
            {(historyRes.data ?? []).map((item) => (
              <li key={item.id} className="text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold uppercase text-slate-900">
                    {String(item.new_status).replace(/_/g, ' ')}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(item.created_at)}
                  </span>
                </div>
                {item.note ? <p className="mt-0.5 text-slate-600">{item.note}</p> : null}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="lg:col-span-4">
        <RequestActionsPanel
          requestId={req.id}
          providerId={req.provider_id}
          currentStatus={req.status as RequestStatus}
          providerCompletionMarkedAt={req.provider_completion_marked_at}
          actorRole={ctx.profile.role === 'admin' && req.customer_id !== ctx.userId ? 'admin' : 'customer'}
          existingReview={(reviewRes.data as Review | null) ?? null}
        />
      </div>
    </div>
  );
}
