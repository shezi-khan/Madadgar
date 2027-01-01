import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { adminProviderModerationSchema } from '@/lib/validation/schemas';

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

  const { data: adminProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (adminProfile?.role !== 'admin') {
    return NextResponse.json({ error: 'Admin privileges required.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminProviderModerationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid moderation request.' }, { status: 400 });
  }

  const { providerId, approvalStatus, note } = parsed.data;

  const { data: updated, error } = await supabase
    .from('provider_profiles')
    .update({
      approval_status: approvalStatus,
      approval_note: note || null,
      is_published: approvalStatus === 'approved',
    })
    .eq('id', providerId)
    .select('*')
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: 'Unable to update provider approval status.' }, { status: 500 });
  }

  await supabase.from('admin_audit_log').insert({
    admin_id: user.id,
    action: `provider_${approvalStatus}`,
    target_type: 'provider_profile',
    target_id: providerId,
    details: {
      approval_status: approvalStatus,
      note: note || null,
      display_name: updated.display_name,
    },
  });

  return NextResponse.json({ provider: updated }, { status: 200 });
}
