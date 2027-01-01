import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

export async function createClient() {
  const cookieStore = await cookies();
  const { url, publicKey, configured } = getSupabasePublicEnv();
  if (!configured) {
    return null;
  }

  return createServerClient(url, publicKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called inside a Server Component where cookies cannot be written;
          // proxy.ts refreshes user sessions on incoming requests.
        }
      },
    },
  });
}
