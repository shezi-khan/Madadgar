import { NextResponse } from 'next/server';
import { getActiveCategories } from '@/lib/data/queries';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

export async function GET() {
  const { configured } = getSupabasePublicEnv();
  if (!configured) {
    return NextResponse.json(
      {
        error: 'Database connection is not configured yet.',
        categories: [],
      },
      { status: 503 }
    );
  }

  const categories = await getActiveCategories();
  return NextResponse.json({ categories }, { status: 200 });
}
