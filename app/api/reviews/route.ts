import { NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { createClient } from '@/lib/supabase/server';
import { createReviewSchema } from '@/lib/validation/schemas';
import { checkReviewEligibility } from '@/lib/permissions/trust';
import { checkRateLimit, getClientIdentifier } from '@/lib/rate-limit';
import type { RequestStatus } from '@/types/database';

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const rl = checkRateLimit({
    key: `review:${getClientIdentifier(request, user.id)}`,
    limit: 6,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many review submissions. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please check your rating and review comment.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { requestId, providerId, rating, comment } = parsed.data;

  const [{ data: sr }, { data: existingReview }, { data: provider }] = await Promise.all([
    supabase
      .from('service_requests')
      .select('id, customer_id, provider_id, status')
      .eq('id', requestId)
      .maybeSingle(),
    supabase.from('reviews').select('id').eq('request_id', requestId).maybeSingle(),
    supabase.from('provider_profiles').select('id, user_id').eq('id', providerId).maybeSingle(),
  ]);

  if (!sr || !provider) {
    return NextResponse.json({ error: 'Completed service request not found.' }, { status: 404 });
  }

  const eligibility = checkReviewEligibility({
    actorUserId: user.id,
    requestCustomerId: sr.customer_id,
    requestProviderId: sr.provider_id,
    targetProviderId: providerId,
    providerOwnerUserId: provider.user_id,
    requestStatus: sr.status as RequestStatus,
    existingReviewId: existingReview?.id ?? null,
  });

  if (!eligibility.eligible) {
    metric('reviews.submit', 1, { outcome: 'ineligible' });
    return NextResponse.json({ error: eligibility.reason }, { status: 403 });
  }

  const { data: createdReview, error: insertError } = await supabase
    .from('reviews')
    .insert({
      request_id: requestId,
      customer_id: user.id,
      provider_id: providerId,
      rating,
      comment: comment || null,
    })
    .select('*')
    .single();

  if (insertError || !createdReview) {
    metric('reviews.submit', 1, { outcome: 'error' });
    return NextResponse.json(
      { error: 'Unable to submit review. A review may already exist for this request.' },
      { status: 400 }
    );
  }

  metric('reviews.submit', 1, { outcome: 'success' });
  return NextResponse.json({ review: createdReview }, { status: 201 });
}
