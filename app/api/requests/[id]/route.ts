import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const idSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid request identifier.' }, { status: 400 });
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

  const { data: serviceRequest, error } = await supabase
    .from('service_requests')
    .select(
      '*, service_categories(id, name, slug), provider_profiles(id, user_id, display_name, avatar_url, city, locality, availability_status)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error || !serviceRequest) {
    return NextResponse.json({ error: 'Service request not found.' }, { status: 404 });
  }

  const { data: viewerProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const providerObj = Array.isArray(serviceRequest.provider_profiles)
    ? serviceRequest.provider_profiles[0]
    : serviceRequest.provider_profiles;

  const isCustomer = serviceRequest.customer_id === user.id;
  const isAssignedProvider = providerObj?.user_id === user.id;
  const isAdmin = viewerProfile?.role === 'admin';

  if (!isCustomer && !isAssignedProvider && !isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  const [historyRes, imagesRes, reviewRes] = await Promise.all([
    supabase
      .from('request_status_history')
      .select('*')
      .eq('request_id', id)
      .order('created_at', { ascending: true }),
    supabase
      .from('request_images')
      .select('*')
      .eq('request_id', id)
      .order('created_at', { ascending: true }),
    supabase.from('reviews').select('*').eq('request_id', id).maybeSingle(),
  ]);

  const rawImages = imagesRes.data ?? [];
  const storageClient = createAdminClient() ?? supabase;
  let images = rawImages;

  if (rawImages.length > 0) {
    const paths = rawImages.map((img) => img.storage_path as string);
    const { data: signedList } = await storageClient.storage
      .from('request-images')
      .createSignedUrls(paths, 3600);

    const urlByPath = new Map<string, string>();
    if (Array.isArray(signedList)) {
      for (const s of signedList) {
        if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
      }
    }

    images = rawImages.map((img) => ({
      ...img,
      signed_url: urlByPath.get(img.storage_path as string) ?? null,
    }));
  }

  // Safely lookup customer display name via admin client if assigned provider/admin views it
  let customerName = 'Customer';
  const adminClient = createAdminClient();
  if (isCustomer) {
    const { data: ownProf } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle();
    customerName = ownProf?.full_name || 'You';
  } else if (adminClient) {
    const { data: custProf } = await adminClient
      .from('profiles')
      .select('full_name')
      .eq('id', serviceRequest.customer_id)
      .maybeSingle();
    customerName = custProf?.full_name || 'Madadgar Customer';
  }

  return NextResponse.json(
    {
      request: serviceRequest,
      customerName,
      history: historyRes.data ?? [],
      images,
      review: reviewRes.data ?? null,
    },
    { status: 200 }
  );
}
