import { NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { createClient } from '@/lib/supabase/server';
import { providerProfileInputSchema } from '@/lib/validation/schemas';
import { normalizeAreaText } from '@/lib/utils';

export async function POST(request: Request) {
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
  const parsed = providerProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Please review the highlighted provider profile fields.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;

  // Fetch user's current profile to preserve admin role if admin, else set provider
  const { data: userProfile } = await supabase
    .from('profiles')
    .select('id, role, avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  if (userProfile && userProfile.role === 'customer') {
    await supabase
      .from('profiles')
      .update({
        role: 'provider',
        full_name: input.displayName,
        city: input.city,
        locality: input.locality,
      })
      .eq('id', user.id);
  }

  const { data: existingProvider } = await supabase
    .from('provider_profiles')
    .select('id, approval_status')
    .eq('user_id', user.id)
    .maybeSingle();

  const providerPayload = {
    user_id: user.id,
    display_name: input.displayName,
    avatar_url: userProfile?.avatar_url ?? null,
    headline: input.headline,
    bio: input.bio,
    years_experience: input.yearsExperience,
    skills: Array.from(new Set(input.skills.map((s) => s.trim()).filter(Boolean))),
    indicative_price: input.indicativePrice ?? null,
    currency: input.currency || 'PKR',
    working_hours: input.workingHours || null,
    country: input.country || 'Pakistan',
    city: input.city,
    locality: input.locality,
    nearby_landmark: input.nearbyLandmark || null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    service_radius_km: input.serviceRadiusKm,
    availability_status: input.availabilityStatus,
    is_published: existingProvider?.approval_status === 'approved' ? input.isPublished : false,
  };

  let providerId = existingProvider?.id as string | undefined;

  if (providerId) {
    const { error: updateErr } = await supabase
      .from('provider_profiles')
      .update(providerPayload)
      .eq('id', providerId);

    if (updateErr) {
      metric('provider.profile.upsert', 1, { outcome: 'error' });
      return NextResponse.json(
        { error: 'Unable to save provider profile changes.' },
        { status: 500 }
      );
    }
  } else {
    const { data: created, error: insertErr } = await supabase
      .from('provider_profiles')
      .insert(providerPayload)
      .select('id')
      .single();

    if (insertErr || !created) {
      metric('provider.profile.upsert', 1, { outcome: 'error' });
      return NextResponse.json(
        { error: 'Unable to create provider profile.' },
        { status: 500 }
      );
    }
    providerId = created.id as string;
  }

  // Sync provider_categories
  await supabase.from('provider_categories').delete().eq('provider_id', providerId);
  const categoryRows = Array.from(new Set(input.categoryIds)).map((categoryId) => ({
    provider_id: providerId,
    category_id: categoryId,
  }));
  const { error: catErr } = await supabase.from('provider_categories').insert(categoryRows);
  if (catErr) {
    return NextResponse.json(
      { error: 'Selected service category is invalid or inactive.' },
      { status: 400 }
    );
  }

  // Sync normalized provider_service_areas (primary area + deduplicated additional areas)
  await supabase.from('provider_service_areas').delete().eq('provider_id', providerId);

  const seenAreas = new Set<string>();
  const areaRows: Array<{
    provider_id: string;
    country: string;
    city: string;
    locality: string;
    nearby_landmark: string | null;
    latitude: number | null;
    longitude: number | null;
    service_radius_km: number;
    is_primary: boolean;
  }> = [];

  const primaryKey = `${normalizeAreaText(input.city)}::${normalizeAreaText(input.locality)}`;
  seenAreas.add(primaryKey);
  areaRows.push({
    provider_id: providerId,
    country: input.country || 'Pakistan',
    city: input.city,
    locality: input.locality,
    nearby_landmark: input.nearbyLandmark || null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    service_radius_km: input.serviceRadiusKm,
    is_primary: true,
  });

  for (const area of input.additionalAreas) {
    const key = `${normalizeAreaText(area.city)}::${normalizeAreaText(area.locality)}`;
    if (seenAreas.has(key)) continue;
    seenAreas.add(key);
    areaRows.push({
      provider_id: providerId,
      country: area.country || input.country || 'Pakistan',
      city: area.city,
      locality: area.locality,
      nearby_landmark: area.nearbyLandmark || null,
      latitude: area.latitude ?? null,
      longitude: area.longitude ?? null,
      service_radius_km: area.serviceRadiusKm ?? input.serviceRadiusKm,
      is_primary: false,
    });
  }

  await supabase.from('provider_service_areas').insert(areaRows);

  const { data: savedProvider } = await supabase
    .from('provider_profiles')
    .select('*')
    .eq('id', providerId)
    .single();

  metric('provider.profile.upsert', 1, { outcome: 'success' });
  return NextResponse.json({ provider: savedProvider }, { status: 200 });
}
