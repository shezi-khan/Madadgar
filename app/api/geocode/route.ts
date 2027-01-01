import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { geocodeAreaQuery } from '@/lib/location/geocoding';
import { checkRateLimit, getClientIdentifier } from '@/lib/rate-limit';

const querySchema = z.object({
  city: z.string().trim().min(2).max(60),
  locality: z.string().trim().max(80).optional(),
  country: z.string().trim().max(60).optional(),
});

export async function GET(request: NextRequest) {
  const clientId = getClientIdentifier(request);
  const limit = checkRateLimit({
    key: `geocode:${clientId}`,
    limit: 15,
    windowMs: 60_000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many geocoding lookups. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const parsed = querySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid city is required.' }, { status: 400 });
  }

  const result = await geocodeAreaQuery(parsed.data);
  if (!result) {
    return NextResponse.json(
      { found: false, message: 'No exact coordinates found for that locality.' },
      { status: 200 }
    );
  }

  return NextResponse.json({ found: true, ...result }, { status: 200 });
}
