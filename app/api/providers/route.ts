import { NextResponse, type NextRequest } from 'next/server';
import { metric } from '@vercel/functions';
import { providerSearchQuerySchema } from '@/lib/validation/schemas';
import { searchProvidersFromDb } from '@/lib/data/queries';

export async function GET(request: NextRequest) {
  const startedAt = performance.now();
  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());

  const parsed = providerSearchQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    metric('providers.search', 1, { outcome: 'validation_error' });
    return NextResponse.json(
      {
        error: 'Invalid search filter parameters.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await searchProvidersFromDb(parsed.data);
    if (!result.configured) {
      metric('providers.search', 1, { outcome: 'unconfigured' });
      return NextResponse.json(
        { error: 'Supabase connection is not configured yet.', providers: [], totalCount: 0 },
        { status: 503 }
      );
    }

    metric('providers.search', 1, {
      outcome: 'success',
      has_coords: parsed.data.lat !== undefined && parsed.data.lng !== undefined ? 'true' : 'false',
    });
    return NextResponse.json(result, { status: 200 });
  } catch {
    metric('providers.search', 1, { outcome: 'error' });
    return NextResponse.json(
      { error: 'Unable to complete provider search right now.' },
      { status: 500 }
    );
  } finally {
    metric('providers.search.duration_ms', performance.now() - startedAt);
  }
}
