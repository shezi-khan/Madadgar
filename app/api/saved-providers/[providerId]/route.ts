import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const idSchema = z.string().uuid();

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ providerId: string }> }
) {
  const { providerId } = await context.params;
  if (!idSchema.safeParse(providerId).success) {
    return NextResponse.json({ error: 'Invalid provider ID.' }, { status: 400 });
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

  const { error } = await supabase
    .from('saved_providers')
    .delete()
    .eq('customer_id', user.id)
    .eq('provider_id', providerId);

  if (error) {
    return NextResponse.json({ error: 'Unable to remove saved provider.' }, { status: 500 });
  }

  return NextResponse.json({ saved: false }, { status: 200 });
}
