/**
 * Centralized environment resolution for Supabase.
 * Supports both modern Supabase key names (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY)
 * and legacy/Marketplace names (NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).
 */
export function getSupabasePublicEnv(): {
  url: string;
  publicKey: string;
  configured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const publicKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    '';

  return {
    url,
    publicKey,
    configured: Boolean(url && publicKey),
  };
}

export function getSupabaseServiceEnv(): {
  url: string;
  serviceKey: string;
  configured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const serviceKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    '';

  return {
    url,
    serviceKey,
    configured: Boolean(url && serviceKey),
  };
}
