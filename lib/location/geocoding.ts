export interface GeocodedAreaResult {
  latitude: number;
  longitude: number;
  displayName: string;
}

/**
 * Responsible OpenStreetMap Nominatim geocoding helper.
 * Respects OSM policy (explicit User-Agent, timeout, single request).
 * Returns null if no reliable match is found — never fabricates coordinates.
 */
export async function geocodeAreaQuery(params: {
  locality?: string;
  city: string;
  country?: string;
}): Promise<GeocodedAreaResult | null> {
  const country = params.country?.trim() || 'Pakistan';
  const parts = [params.locality?.trim(), params.city.trim(), country].filter(Boolean);
  if (parts.length === 0) return null;

  const query = parts.join(', ');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://madadgar.vercel.app';

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('countrycodes', 'pk');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        'User-Agent': `MadadgarMarketplace/1.0 (${appUrl})`,
      },
      signal: controller.signal,
      next: { revalidate: 86400 },
    });

    if (!res.ok) return null;

    const results = (await res.json()) as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
    }>;

    const first = results[0];
    if (!first?.lat || !first?.lon) return null;

    const latitude = Number.parseFloat(first.lat);
    const longitude = Number.parseFloat(first.lon);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;

    return {
      latitude,
      longitude,
      displayName: first.display_name || query,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
