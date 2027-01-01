import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { adminCategorySchema } from '@/lib/validation/schemas';

async function verifyAdmin() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, adminId: null, status: 503 as const };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, adminId: null, status: 401 as const };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') return { supabase, adminId: null, status: 403 as const };
  return { supabase, adminId: user.id, status: 200 as const };
}

export async function POST(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.supabase || !auth.adminId) {
    return NextResponse.json({ error: 'Admin authorization required.' }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please check category details.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from('service_categories')
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      icon: parsed.data.icon,
      is_active: parsed.data.isActive,
      sort_order: parsed.data.sortOrder,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: 'Failed to create category. Name or slug may already exist.' },
      { status: 400 }
    );
  }

  await auth.supabase.from('admin_audit_log').insert({
    admin_id: auth.adminId,
    action: 'category_created',
    target_type: 'service_category',
    target_id: data.id,
    details: { name: data.name, slug: data.slug },
  });

  return NextResponse.json({ category: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.supabase || !auth.adminId) {
    return NextResponse.json({ error: 'Admin authorization required.' }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminCategorySchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: 'Valid category ID and fields are required.' }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from('service_categories')
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      icon: parsed.data.icon,
      is_active: parsed.data.isActive,
      sort_order: parsed.data.sortOrder,
    })
    .eq('id', parsed.data.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to update category.' }, { status: 400 });
  }

  await auth.supabase.from('admin_audit_log').insert({
    admin_id: auth.adminId,
    action: 'category_updated',
    target_type: 'service_category',
    target_id: data.id,
    details: { name: data.name, slug: data.slug, is_active: data.is_active },
  });

  return NextResponse.json({ category: data }, { status: 200 });
}
