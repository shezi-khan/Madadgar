import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { savedProviderSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to save providers.' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = savedProviderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid provider ID.' }, { status: 400 });
  }

  const { error } = await supabase.from('saved_providers').upsert(
    {
      customer_id: user.id,
      provider_id: parsed.data.providerId,
    },
    { onConflict: 'customer_id,provider_id' }
  );

  if (error) {
    return NextResponse.json({ error: 'Unable to save provider.' }, { status: 500 });
  }

  return NextResponse.json({ saved: true }, { status: 200 });
}
