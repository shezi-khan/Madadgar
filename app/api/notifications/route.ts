import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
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

  const limit = Math.min(40, Math.max(1, Number(request.nextUrl.searchParams.get('limit') || 20)));

  const [{ data: notifications, error }, { count: unreadCount }] = await Promise.all([
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .is('read_at', null),
  ]);

  if (error) {
    return NextResponse.json({ error: 'Unable to fetch notifications.' }, { status: 500 });
  }

  return NextResponse.json(
    {
      notifications: notifications ?? [],
      unreadCount: unreadCount ?? 0,
    },
    { status: 200 }
  );
}

export async function PATCH() {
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
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .is('read_at', null);

  if (error) {
    return NextResponse.json({ error: 'Unable to mark notifications read.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
