import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const idSchema = z.string().uuid();

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid portfolio item ID.' }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Storage not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { data: item } = await supabase
    .from('provider_portfolio')
    .select('id, image_path, provider_id, provider_profiles!inner(user_id)')
    .eq('id', id)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: 'Portfolio item not found.' }, { status: 404 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const ownerRow = Array.isArray(item.provider_profiles)
    ? item.provider_profiles[0]
    : item.provider_profiles;

  const isOwner = ownerRow?.user_id === user.id;
  const isAdmin = profile?.role === 'admin';

  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  await supabase.storage.from('provider-portfolio').remove([item.image_path]);
  const { error: deleteErr } = await supabase.from('provider_portfolio').delete().eq('id', id);

  if (deleteErr) {
    return NextResponse.json({ error: 'Failed to remove portfolio item.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
