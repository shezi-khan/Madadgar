import { NextResponse } from 'next/server';
import { getSupabasePublicEnv } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabaseEnv = getSupabasePublicEnv();
  const aiConfigured = Boolean(
    process.env.OPENROUTER_API_KEY?.trim() && process.env.OPENROUTER_MODEL?.trim()
  );

  let databaseReachable = false;
  if (supabaseEnv.configured) {
    const supabase = await createClient();
    if (supabase) {
      const { error } = await supabase
        .from('service_categories')
        .select('id', { head: true, count: 'exact' })
        .limit(1);
      databaseReachable = !error;
    }
  }

  return NextResponse.json(
    {
      status: supabaseEnv.configured && databaseReachable ? 'ok' : 'degraded',
      service: 'madadgar-mvp',
      timestamp: new Date().toISOString(),
      checks: {
        supabaseConfigured: supabaseEnv.configured,
        databaseReachable,
        aiAssistantConfigured: aiConfigured,
      },
    },
    { status: 200 }
  );
}
