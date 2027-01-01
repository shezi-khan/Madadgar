import { createBrowserClient } from '@supabase/ssr';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

export function createClient() {
  const { url, publicKey, configured } = getSupabasePublicEnv();
  if (!configured) {
    throw new Error(
      'Supabase client environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) are not configured.'
    );
  }
  return createBrowserClient(url, publicKey);
}
