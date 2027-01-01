import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  MAX_PORTFOLIO_IMAGES,
  portfolioMetadataSchema,
  validateImageFile,
} from '@/lib/validation/schemas';
import { sanitizeStorageExtension } from '@/lib/utils';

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

  const { data: provider } = await supabase
    .from('provider_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!provider) {
    return NextResponse.json(
      { error: 'Complete provider onboarding before uploading portfolio photos.' },
      { status: 403 }
    );
  }

  const { count: currentCount } = await supabase
    .from('provider_portfolio')
    .select('id', { count: 'exact', head: true })
    .eq('provider_id', provider.id);

  if ((currentCount ?? 0) >= MAX_PORTFOLIO_IMAGES) {
    return NextResponse.json(
      { error: `You can store up to ${MAX_PORTFOLIO_IMAGES} portfolio images.` },
      { status: 400 }
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('image');
  const rawCaption = formData?.get('caption');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Please attach an image file.' }, { status: 400 });
  }

  const fileCheck = validateImageFile(file);
  if (!fileCheck.valid) {
    return NextResponse.json({ error: fileCheck.error }, { status: 400 });
  }

  const captionParsed = portfolioMetadataSchema.safeParse({
    caption: typeof rawCaption === 'string' ? rawCaption : undefined,
  });
  if (!captionParsed.success) {
    return NextResponse.json({ error: 'Caption is too long.' }, { status: 400 });
  }

  const ext = sanitizeStorageExtension(file.type);
  if (!ext) {
    return NextResponse.json({ error: 'Unsupported image format.' }, { status: 400 });
  }

  const storagePath = `${user.id}/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await supabase.storage
    .from('provider-portfolio')
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json({ error: 'Failed to upload portfolio image.' }, { status: 500 });
  }

  const { data: created, error: dbErr } = await supabase
    .from('provider_portfolio')
    .insert({
      provider_id: provider.id,
      image_path: storagePath,
      caption: captionParsed.data.caption || null,
    })
    .select('*')
    .single();

  if (dbErr || !created) {
    await supabase.storage.from('provider-portfolio').remove([storagePath]);
    return NextResponse.json({ error: 'Failed to save portfolio record.' }, { status: 500 });
  }

  const { data: signed } = await supabase.storage
    .from('provider-portfolio')
    .createSignedUrl(storagePath, 3600);

  return NextResponse.json(
    {
      item: {
        ...created,
        image_url: signed?.signedUrl ?? null,
      },
    },
    { status: 201 }
  );
}
