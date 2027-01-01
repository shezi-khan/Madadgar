import { NextResponse, type NextRequest } from 'next/server';
import { metric } from '@vercel/functions';
import { createClient } from '@/lib/supabase/server';
import {
  createServiceRequestSchema,
  MAX_REQUEST_IMAGES,
  validateImageFile,
} from '@/lib/validation/schemas';
import { checkRateLimit, getClientIdentifier } from '@/lib/rate-limit';
import { sanitizeStorageExtension } from '@/lib/utils';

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

  const view = request.nextUrl.searchParams.get('view') || 'customer';
  const statusFilter = request.nextUrl.searchParams.get('status') || 'all';
  const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') || 1));
  const limit = Math.min(30, Math.max(1, Number(request.nextUrl.searchParams.get('limit') || 15)));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from('service_requests')
    .select(
      '*, service_categories(name, slug), provider_profiles(id, display_name, avatar_url, city, locality)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (view === 'provider') {
    const { data: provider } = await supabase
      .from('provider_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!provider) {
      return NextResponse.json({ requests: [], totalCount: 0, page, limit }, { status: 200 });
    }
    query = query.eq('provider_id', provider.id);
  } else {
    query = query.eq('customer_id', user.id);
  }

  if (statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }

  const { data, count, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Unable to fetch service requests.' }, { status: 500 });
  }

  return NextResponse.json(
    {
      requests: data ?? [],
      totalCount: count ?? 0,
      page,
      limit,
    },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to submit a service request.' }, { status: 401 });
  }

  const rl = checkRateLimit({
    key: `create-request:${getClientIdentifier(request, user.id)}`,
    limit: 10,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests created in a short time. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let rawFields: Record<string, unknown> = {};
    let files: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      rawFields = {
        providerId: formData.get('providerId'),
        categoryId: formData.get('categoryId'),
        title: formData.get('title'),
        description: formData.get('description'),
        city: formData.get('city'),
        locality: formData.get('locality'),
        preferredDate: formData.get('preferredDate') || '',
        preferredTime: formData.get('preferredTime') || '',
        latitude: formData.get('latitude') ? Number(formData.get('latitude')) : null,
        longitude: formData.get('longitude') ? Number(formData.get('longitude')) : null,
      };
      files = formData
        .getAll('images')
        .filter((entry): entry is File => entry instanceof File && entry.size > 0);
    } else {
      rawFields = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    }

    if (files.length > MAX_REQUEST_IMAGES) {
      return NextResponse.json(
        { error: `You can upload up to ${MAX_REQUEST_IMAGES} photographs per service request.` },
        { status: 400 }
      );
    }

    for (const file of files) {
      const check = validateImageFile(file);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    const parsed = createServiceRequestSchema.safeParse(rawFields);
    if (!parsed.success) {
      metric('requests.create', 1, { outcome: 'validation_error' });
      return NextResponse.json(
        {
          error: 'Please review your service request details.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Verify target provider is approved, published, and not the requester themselves
    const [{ data: provider }, { data: category }] = await Promise.all([
      supabase
        .from('provider_profiles')
        .select('id, user_id, approval_status, is_published')
        .eq('id', input.providerId)
        .maybeSingle(),
      supabase
        .from('service_categories')
        .select('id, is_active')
        .eq('id', input.categoryId)
        .maybeSingle(),
    ]);

    if (!provider || provider.approval_status !== 'approved' || !provider.is_published) {
      return NextResponse.json(
        { error: 'Selected service provider is not currently available for requests.' },
        { status: 400 }
      );
    }

    if (provider.user_id === user.id) {
      return NextResponse.json(
        { error: 'You cannot submit a service request to your own provider profile.' },
        { status: 400 }
      );
    }

    if (!category || !category.is_active) {
      return NextResponse.json(
        { error: 'Selected service category is not active.' },
        { status: 400 }
      );
    }

    const { data: createdRequest, error: insertError } = await supabase
      .from('service_requests')
      .insert({
        customer_id: user.id,
        provider_id: input.providerId,
        category_id: input.categoryId,
        title: input.title,
        description: input.description,
        city: input.city,
        locality: input.locality,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        preferred_date: input.preferredDate || null,
        preferred_time: input.preferredTime || null,
        status: 'pending',
      })
      .select('*')
      .single();

    if (insertError || !createdRequest) {
      metric('requests.create', 1, { outcome: 'error' });
      return NextResponse.json(
        { error: 'Failed to create service request.' },
        { status: 500 }
      );
    }

    await supabase.from('request_status_history').insert({
      request_id: createdRequest.id,
      changed_by: user.id,
      old_status: null,
      new_status: 'pending',
      note: 'Service request submitted by customer.',
    });

    // Upload optional request images into private bucket: request-images/<request_id>/<uuid>.<ext>
    const uploadedPaths: string[] = [];
    for (const file of files) {
      const ext = sanitizeStorageExtension(file.type);
      if (!ext) continue;
      const storagePath = `${createdRequest.id}/${crypto.randomUUID()}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      const { error: uploadErr } = await supabase.storage
        .from('request-images')
        .upload(storagePath, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (!uploadErr) {
        uploadedPaths.push(storagePath);
      }
    }

    if (uploadedPaths.length > 0) {
      await supabase.from('request_images').insert(
        uploadedPaths.map((storagePath) => ({
          request_id: createdRequest.id,
          uploaded_by: user.id,
          storage_path: storagePath,
        }))
      );
    }

    metric('requests.create', 1, { outcome: 'success' });
    return NextResponse.json({ request: createdRequest }, { status: 201 });
  } finally {
    metric('requests.create.duration_ms', performance.now() - startedAt);
  }
}
