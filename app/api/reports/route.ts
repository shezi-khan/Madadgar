import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createReportSchema } from '@/lib/validation/schemas';
import { checkRateLimit, getClientIdentifier } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to submit a report.' }, { status: 401 });
  }

  const rl = checkRateLimit({
    key: `report:${getClientIdentifier(request, user.id)}`,
    limit: 5,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many report submissions. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || 'Please check report fields.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('reports')
    .insert({
      reporter_id: user.id,
      provider_id: parsed.data.providerId ?? null,
      request_id: parsed.data.requestId ?? null,
      review_id: parsed.data.reviewId ?? null,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
      status: 'open',
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Unable to submit report.' }, { status: 500 });
  }

  return NextResponse.json({ report: data }, { status: 201 });
}
