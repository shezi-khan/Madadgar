import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  adminReportModerationSchema,
  adminReviewModerationSchema,
} from '@/lib/validation/schemas';

export async function PATCH(request: Request) {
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

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authorization required.' }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (body.kind === 'review') {
    const parsed = adminReviewModerationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Provide a valid review ID and moderation reason.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('reviews')
      .update({
        is_hidden: parsed.data.isHidden,
        moderation_reason: parsed.data.reason,
        moderated_by: user.id,
        moderated_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.reviewId)
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Failed to update review visibility.' }, { status: 500 });
    }

    await supabase.from('admin_audit_log').insert({
      admin_id: user.id,
      action: parsed.data.isHidden ? 'review_hidden' : 'review_restored',
      target_type: 'review',
      target_id: data.id,
      details: {
        provider_id: data.provider_id,
        reason: parsed.data.reason,
      },
    });

    return NextResponse.json({ review: data }, { status: 200 });
  }

  if (body.kind === 'report') {
    const parsed = adminReportModerationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid report moderation fields.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('reports')
      .update({
        status: parsed.data.status,
        resolution_note: parsed.data.resolutionNote || null,
      })
      .eq('id', parsed.data.reportId)
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Failed to update report status.' }, { status: 500 });
    }

    await supabase.from('admin_audit_log').insert({
      admin_id: user.id,
      action: `report_${parsed.data.status}`,
      target_type: 'report',
      target_id: data.id,
      details: {
        status: parsed.data.status,
        resolution_note: parsed.data.resolutionNote || null,
      },
    });

    return NextResponse.json({ report: data }, { status: 200 });
  }

  return NextResponse.json({ error: 'Unsupported moderation target.' }, { status: 400 });
}
