import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { customerProfileSchema, validateImageFile } from '@/lib/validation/schemas';
import { sanitizeStorageExtension } from '@/lib/utils';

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

  const body = await request.json().catch(() => null);
  const parsed = customerProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please check your profile fields.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      city: parsed.data.city || null,
      locality: parsed.data.locality || null,
      preferred_language: parsed.data.preferredLanguage,
    })
    .eq('id', user.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Unable to update profile right now.' }, { status: 500 });
  }

  return NextResponse.json({ profile: data }, { status: 200 });
}

export async function POST(request: Request) {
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

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('avatar');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Please choose an image file.' }, { status: 400 });
  }

  const check = validateImageFile(file);
  if (!check.valid) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const ext = sanitizeStorageExtension(file.type);
  if (!ext) {
    return NextResponse.json({ error: 'Unsupported image format.' }, { status: 400 });
  }

  const storagePath = `${user.id}/avatar-${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage.from('avatars').upload(storagePath, buffer, {
    contentType: file.type,
    upsert: false,
  });

  if (uploadError) {
    return NextResponse.json({ error: 'Failed to upload profile photo.' }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('avatars').getPublicUrl(storagePath);

  await Promise.all([
    supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id),
    supabase.from('provider_profiles').update({ avatar_url: publicUrl }).eq('user_id', user.id),
  ]);

  return NextResponse.json({ avatarUrl: publicUrl }, { status: 200 });
}
