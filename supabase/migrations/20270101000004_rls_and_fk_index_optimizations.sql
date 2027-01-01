-- ============================================================================
-- MADADGAR MVP — Migration 04: Consolidate Permissive SELECT Policies & FK Indexes
-- Eliminates Supabase linter 0006_multiple_permissive_policies & 0001_unindexed_foreign_keys
-- ============================================================================

-- 1. service_categories SELECT consolidation
drop policy if exists "categories_select_active_public" on public.service_categories;
drop policy if exists "categories_select_admin_all" on public.service_categories;

create policy "categories_select_anon"
  on public.service_categories for select
  to anon
  using (is_active = true);

create policy "categories_select_authenticated"
  on public.service_categories for select
  to authenticated
  using (is_active = true or app_private.is_admin());

-- 2. provider_profiles SELECT consolidation
drop policy if exists "providers_select_public_approved" on public.provider_profiles;
drop policy if exists "providers_select_own_or_admin_or_requester" on public.provider_profiles;

create policy "providers_select_anon"
  on public.provider_profiles for select
  to anon
  using (approval_status = 'approved' and is_published = true);

create policy "providers_select_authenticated"
  on public.provider_profiles for select
  to authenticated
  using (
    (approval_status = 'approved' and is_published = true)
    or (select auth.uid()) = user_id
    or app_private.is_admin()
    or exists (
      select 1 from public.service_requests sr
      where sr.provider_id = provider_profiles.id
        and sr.customer_id = (select auth.uid())
    )
  );

-- 3. provider_service_areas SELECT consolidation
drop policy if exists "service_areas_select_public" on public.provider_service_areas;
drop policy if exists "service_areas_select_owner_or_admin" on public.provider_service_areas;

create policy "service_areas_select_anon"
  on public.provider_service_areas for select
  to anon
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and pp.approval_status = 'approved'
        and pp.is_published = true
    )
  );

create policy "service_areas_select_authenticated"
  on public.provider_service_areas for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and (
          (pp.approval_status = 'approved' and pp.is_published = true)
          or pp.user_id = (select auth.uid())
        )
    )
  );

-- 4. provider_categories SELECT consolidation
drop policy if exists "provider_categories_select_public" on public.provider_categories;
drop policy if exists "provider_categories_select_owner_or_admin" on public.provider_categories;

create policy "provider_categories_select_anon"
  on public.provider_categories for select
  to anon
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_categories.provider_id
        and pp.approval_status = 'approved'
        and pp.is_published = true
    )
  );

create policy "provider_categories_select_authenticated"
  on public.provider_categories for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_categories.provider_id
        and (
          (pp.approval_status = 'approved' and pp.is_published = true)
          or pp.user_id = (select auth.uid())
        )
    )
  );

-- 5. provider_portfolio SELECT consolidation
drop policy if exists "portfolio_select_public_approved" on public.provider_portfolio;
drop policy if exists "portfolio_select_owner_or_admin" on public.provider_portfolio;

create policy "portfolio_select_anon"
  on public.provider_portfolio for select
  to anon
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_portfolio.provider_id
        and pp.approval_status = 'approved'
        and pp.is_published = true
    )
  );

create policy "portfolio_select_authenticated"
  on public.provider_portfolio for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_portfolio.provider_id
        and (
          (pp.approval_status = 'approved' and pp.is_published = true)
          or pp.user_id = (select auth.uid())
        )
    )
  );

-- 6. reviews SELECT consolidation
drop policy if exists "reviews_select_public_visible" on public.reviews;
drop policy if exists "reviews_select_admin_or_author" on public.reviews;

create policy "reviews_select_anon"
  on public.reviews for select
  to anon
  using (is_hidden = false);

create policy "reviews_select_authenticated"
  on public.reviews for select
  to authenticated
  using (
    is_hidden = false
    or customer_id = (select auth.uid())
    or app_private.is_admin()
  );

-- 7. Covering indexes for remaining foreign keys
create index if not exists idx_admin_audit_log_admin_id on public.admin_audit_log(admin_id);
create index if not exists idx_notifications_related_request on public.notifications(related_request_id);
create index if not exists idx_reports_provider_id on public.reports(provider_id);
create index if not exists idx_reports_request_id on public.reports(request_id);
create index if not exists idx_reports_review_id on public.reports(review_id);
create index if not exists idx_request_images_uploaded_by on public.request_images(uploaded_by);
create index if not exists idx_request_status_history_changed_by on public.request_status_history(changed_by);
create index if not exists idx_reviews_category_id on public.reviews(category_id);
create index if not exists idx_reviews_moderated_by on public.reviews(moderated_by);
