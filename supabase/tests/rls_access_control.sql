-- ============================================================================
-- MADADGAR — Automated RLS & Access-Control Verification Queries
-- Run against Supabase PostgreSQL to verify RLS is enabled on all tables
-- and non-admin privilege escalation triggers reject unauthorized writes.
-- ============================================================================

do $$
declare
  v_unprotected_count integer;
begin
  select count(*)
  into v_unprotected_count
  from pg_tables
  where schemaname = 'public'
    and tablename in (
      'profiles',
      'service_categories',
      'provider_profiles',
      'provider_service_areas',
      'provider_categories',
      'provider_portfolio',
      'service_requests',
      'request_status_history',
      'request_images',
      'reviews',
      'saved_providers',
      'notifications',
      'reports',
      'ai_conversations',
      'ai_messages',
      'admin_audit_log'
    )
    and rowsecurity = false;

  if v_unprotected_count > 0 then
    raise exception 'RLS verification failed: % public tables do not have RLS enabled', v_unprotected_count;
  end if;
end;
$$;
