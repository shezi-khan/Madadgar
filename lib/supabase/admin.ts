import { createClient as createSupabaseAdminClient } from '@supabase/supabase-js';
import { getSupabaseServiceEnv } from '@/lib/supabase/env';

/**
 * Narrowly-scoped server-only administrative Supabase client.
 * Used ONLY for server-validated privileged operations where cross-user notifications
 * or signed URL generation for authorized participants is required after strict server checks.
 * NEVER import this module in client components.
 */
export function createAdminClient() {
  const { url, serviceKey, configured } = getSupabaseServiceEnv();
  if (!configured) {
    return null;
  }

  return createSupabaseAdminClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
