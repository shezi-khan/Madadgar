import { NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { updateRequestStatusSchema } from '@/lib/validation/schemas';
import {
  evaluateStatusTransition,
  type RequestActorRole,
} from '@/lib/permissions/status-transitions';
import type { RequestStatus } from '@/types/database';

const idSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid request identifier.' }, { status: 400 });
  }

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

  const body = await request.json().catch(() => null);
  const parsed = updateRequestStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid status transition request.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { action, note } = parsed.data;

  const [{ data: sr }, { data: viewerProfile }] = await Promise.all([
    supabase
      .from('service_requests')
      .select('*, provider_profiles!inner(id, user_id)')
      .eq('id', id)
      .maybeSingle(),
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
  ]);

  if (!sr) {
    return NextResponse.json({ error: 'Service request not found.' }, { status: 404 });
  }

  const providerRow = Array.isArray(sr.provider_profiles)
    ? sr.provider_profiles[0]
    : sr.provider_profiles;

  let actorRole: RequestActorRole | null = null;
  if (
    viewerProfile?.role === 'admin' &&
    (action === 'admin_resolve_completed' || action === 'admin_resolve_cancelled')
  ) {
    actorRole = 'admin';
  } else if (sr.customer_id === user.id) {
    actorRole = 'customer';
  } else if (providerRow?.user_id === user.id) {
    actorRole = 'provider';
  } else if (viewerProfile?.role === 'admin') {
    actorRole = 'admin';
  }

  if (!actorRole) {
    return NextResponse.json({ error: 'You do not have permission to update this request.' }, { status: 403 });
  }

  const evaluation = evaluateStatusTransition({
    currentStatus: sr.status as RequestStatus,
    action,
    actorRole,
    providerCompletionMarkedAt: sr.provider_completion_marked_at,
    customerCompletionConfirmedAt: sr.customer_completion_confirmed_at,
  });

  if (!evaluation.allowed || !evaluation.nextStatus) {
    metric('requests.status_transition', 1, { outcome: 'denied', action });
    return NextResponse.json(
      { error: evaluation.error || 'Transition not permitted.' },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const updatePayload: Record<string, unknown> = {
    status: evaluation.nextStatus,
  };

  if (evaluation.markProviderCompleted) {
    updatePayload.provider_completion_marked_at = nowIso;
  }
  if (evaluation.markCustomerConfirmed) {
    updatePayload.customer_completion_confirmed_at = nowIso;
  }
  if (evaluation.nextStatus === 'cancelled' && note) {
    updatePayload.cancellation_reason = note;
  }
  if (evaluation.nextStatus === 'disputed' && note) {
    updatePayload.dispute_reason = note;
  }

  const { data: updated, error: updateErr } = await supabase
    .from('service_requests')
    .update(updatePayload)
    .eq('id', id)
    .select('*')
    .single();

  if (updateErr || !updated) {
    metric('requests.status_transition', 1, { outcome: 'error', action });
    return NextResponse.json({ error: 'Unable to update request status.' }, { status: 500 });
  }

  const defaultNotes: Record<string, string> = {
    accept: 'Provider accepted the service request.',
    reject: 'Provider declined the service request.',
    cancel: 'Service request cancelled.',
    start_work: 'Provider started work on the job.',
    mark_work_done: 'Provider marked work finished — awaiting customer confirmation.',
    confirm_completion: 'Customer confirmed job completion.',
    dispute: 'Dispute opened for administrative review.',
    admin_resolve_completed: 'Administrator resolved dispute and marked job completed.',
    admin_resolve_cancelled: 'Administrator resolved dispute and cancelled request.',
  };

  await supabase.from('request_status_history').insert({
    request_id: id,
    changed_by: user.id,
    old_status: sr.status,
    new_status: evaluation.markProviderCompleted ? 'work_marked_done' : evaluation.nextStatus,
    note: note || defaultNotes[action] || null,
  });

  metric('requests.status_transition', 1, { outcome: 'success', action });
  return NextResponse.json({ request: updated }, { status: 200 });
}
