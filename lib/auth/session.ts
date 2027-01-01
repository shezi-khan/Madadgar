import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile, ProviderProfile } from '@/types/database';

export interface CurrentUserContext {
  configured: boolean;
  userId: string | null;
  email: string | null;
  emailVerified: boolean;
  profile: Profile | null;
  providerProfile: ProviderProfile | null;
  unreadNotifications: number;
}

/**
 * Per-request cached authentication & role lookup.
 * Uses server-verified supabase.auth.getUser() — never trusts unverified cookie claims.
 */
export const getCurrentUserContext = cache(async (): Promise<CurrentUserContext> => {
  const supabase = await createClient();
  if (!supabase) {
    return {
      configured: false,
      userId: null,
      email: null,
      emailVerified: false,
      profile: null,
      providerProfile: null,
      unreadNotifications: 0,
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      configured: true,
      userId: null,
      email: null,
      emailVerified: false,
      profile: null,
      providerProfile: null,
      unreadNotifications: 0,
    };
  }

  const [profileRes, providerRes, unreadRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('provider_profiles').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .is('read_at', null),
  ]);

  let profile = (profileRes.data as Profile | null) ?? null;

  // Ensure profile row exists if user was created prior to trigger setup
  if (!profile) {
    const fallbackName =
      (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
      user.email?.split('@')[0] ||
      'Madadgar User';

    const { data: inserted } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fallbackName,
          email: user.email ?? null,
          role: 'customer',
        },
        { onConflict: 'id' }
      )
      .select('*')
      .maybeSingle();

    profile = (inserted as Profile | null) ?? null;
  }

  return {
    configured: true,
    userId: user.id,
    email: user.email ?? null,
    emailVerified: Boolean(user.email_confirmed_at),
    profile,
    providerProfile: (providerRes.data as ProviderProfile | null) ?? null,
    unreadNotifications: unreadRes.count ?? 0,
  };
});

export async function requireAuthenticatedUser(redirectTo = '/login') {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    redirect('/login?error=supabase_not_configured');
  }
  if (!ctx.userId || !ctx.profile) {
    redirect(redirectTo);
  }
  return ctx as CurrentUserContext & { userId: string; profile: Profile };
}

export async function requireAdminUser() {
  const ctx = await requireAuthenticatedUser('/login?next=/admin');
  if (ctx.profile.role !== 'admin') {
    redirect('/dashboard?error=unauthorized_admin');
  }
  return ctx;
}
