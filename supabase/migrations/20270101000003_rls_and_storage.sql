-- ============================================================================
-- MADADGAR MVP — Migration 03: Row Level Security, Grants, Storage & Taxonomy
-- ============================================================================

-- Explicit Data API schema/table grants (paired with strict RLS on every table)
grant usage on schema public to anon, authenticated;

grant select on public.service_categories to anon, authenticated;
grant insert, update, delete on public.service_categories to authenticated;

grant select on public.provider_profiles to anon, authenticated;
grant insert, update on public.provider_profiles to authenticated;

grant select on public.provider_service_areas to anon, authenticated;
grant insert, update, delete on public.provider_service_areas to authenticated;

grant select on public.provider_categories to anon, authenticated;
grant insert, update, delete on public.provider_categories to authenticated;

grant select on public.provider_portfolio to anon, authenticated;
grant insert, update, delete on public.provider_portfolio to authenticated;

grant select on public.reviews to anon, authenticated;
grant insert, update on public.reviews to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.service_requests to authenticated;
grant select, insert on public.request_status_history to authenticated;
grant select, insert, delete on public.request_images to authenticated;
grant select, insert, delete on public.saved_providers to authenticated;
grant select, insert, update on public.notifications to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select, insert, update, delete on public.ai_conversations to authenticated;
grant select, insert, delete on public.ai_messages to authenticated;
grant select, insert on public.admin_audit_log to authenticated;

-- Enable RLS on all tables in public
alter table public.profiles enable row level security;
alter table public.service_categories enable row level security;
alter table public.provider_profiles enable row level security;
alter table public.provider_service_areas enable row level security;
alter table public.provider_categories enable row level security;
alter table public.provider_portfolio enable row level security;
alter table public.service_requests enable row level security;
alter table public.request_status_history enable row level security;
alter table public.request_images enable row level security;
alter table public.reviews enable row level security;
alter table public.saved_providers enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.admin_audit_log enable row level security;

-- 1. profiles policies (Private: never publicly readable so email/phone stay private)
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or app_private.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or app_private.is_admin())
  with check ((select auth.uid()) = id or app_private.is_admin());

-- 2. service_categories policies
drop policy if exists "categories_select_active_public" on public.service_categories;
create policy "categories_select_active_public"
  on public.service_categories for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "categories_select_admin_all" on public.service_categories;
create policy "categories_select_admin_all"
  on public.service_categories for select
  to authenticated
  using (app_private.is_admin());

drop policy if exists "categories_insert_admin" on public.service_categories;
create policy "categories_insert_admin"
  on public.service_categories for insert
  to authenticated
  with check (app_private.is_admin());

drop policy if exists "categories_update_admin" on public.service_categories;
create policy "categories_update_admin"
  on public.service_categories for update
  to authenticated
  using (app_private.is_admin())
  with check (app_private.is_admin());

drop policy if exists "categories_delete_admin" on public.service_categories;
create policy "categories_delete_admin"
  on public.service_categories for delete
  to authenticated
  using (app_private.is_admin());

-- 3. provider_profiles policies
drop policy if exists "providers_select_public_approved" on public.provider_profiles;
create policy "providers_select_public_approved"
  on public.provider_profiles for select
  to anon, authenticated
  using (approval_status = 'approved' and is_published = true);

drop policy if exists "providers_select_own_or_admin_or_requester" on public.provider_profiles;
create policy "providers_select_own_or_admin_or_requester"
  on public.provider_profiles for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or app_private.is_admin()
    or exists (
      select 1 from public.service_requests sr
      where sr.provider_id = provider_profiles.id
        and sr.customer_id = (select auth.uid())
    )
  );

drop policy if exists "providers_insert_own" on public.provider_profiles;
create policy "providers_insert_own"
  on public.provider_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "providers_update_own_or_admin" on public.provider_profiles;
create policy "providers_update_own_or_admin"
  on public.provider_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id or app_private.is_admin())
  with check ((select auth.uid()) = user_id or app_private.is_admin());

-- 4. provider_service_areas policies
drop policy if exists "service_areas_select_public" on public.provider_service_areas;
create policy "service_areas_select_public"
  on public.provider_service_areas for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and pp.approval_status = 'approved'
        and pp.is_published = true
    )
  );

drop policy if exists "service_areas_select_owner_or_admin" on public.provider_service_areas;
create policy "service_areas_select_owner_or_admin"
  on public.provider_service_areas for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "service_areas_insert_owner" on public.provider_service_areas;
create policy "service_areas_insert_owner"
  on public.provider_service_areas for insert
  to authenticated
  with check (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "service_areas_update_owner" on public.provider_service_areas;
create policy "service_areas_update_owner"
  on public.provider_service_areas for update
  to authenticated
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and pp.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "service_areas_delete_owner" on public.provider_service_areas;
create policy "service_areas_delete_owner"
  on public.provider_service_areas for delete
  to authenticated
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_service_areas.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

-- 5. provider_categories policies
drop policy if exists "provider_categories_select_public" on public.provider_categories;
create policy "provider_categories_select_public"
  on public.provider_categories for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_categories.provider_id
        and pp.approval_status = 'approved'
        and pp.is_published = true
    )
  );

drop policy if exists "provider_categories_select_owner_or_admin" on public.provider_categories;
create policy "provider_categories_select_owner_or_admin"
  on public.provider_categories for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_categories.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "provider_categories_insert_owner" on public.provider_categories;
create policy "provider_categories_insert_owner"
  on public.provider_categories for insert
  to authenticated
  with check (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_categories.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "provider_categories_delete_owner" on public.provider_categories;
create policy "provider_categories_delete_owner"
  on public.provider_categories for delete
  to authenticated
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_categories.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

-- 6. provider_portfolio policies
drop policy if exists "portfolio_select_public_approved" on public.provider_portfolio;
create policy "portfolio_select_public_approved"
  on public.provider_portfolio for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_portfolio.provider_id
        and pp.approval_status = 'approved'
        and pp.is_published = true
    )
  );

drop policy if exists "portfolio_select_owner_or_admin" on public.provider_portfolio;
create policy "portfolio_select_owner_or_admin"
  on public.provider_portfolio for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_portfolio.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "portfolio_insert_owner" on public.provider_portfolio;
create policy "portfolio_insert_owner"
  on public.provider_portfolio for insert
  to authenticated
  with check (
    exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_portfolio.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "portfolio_delete_owner_or_admin" on public.provider_portfolio;
create policy "portfolio_delete_owner_or_admin"
  on public.provider_portfolio for delete
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = provider_portfolio.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

-- 7. service_requests policies (Visible ONLY to customer, assigned provider, or admin; no delete)
drop policy if exists "requests_select_participant_or_admin" on public.service_requests;
create policy "requests_select_participant_or_admin"
  on public.service_requests for select
  to authenticated
  using (
    customer_id = (select auth.uid())
    or app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = service_requests.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

drop policy if exists "requests_insert_customer" on public.service_requests;
create policy "requests_insert_customer"
  on public.service_requests for insert
  to authenticated
  with check (
    customer_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1 from public.service_categories sc
      where sc.id = service_requests.category_id
        and sc.is_active = true
    )
    and exists (
      select 1 from public.provider_profiles pp
      where pp.id = service_requests.provider_id
        and pp.approval_status = 'approved'
        and pp.is_published = true
        and pp.user_id <> (select auth.uid())
    )
  );

drop policy if exists "requests_update_participant_or_admin" on public.service_requests;
create policy "requests_update_participant_or_admin"
  on public.service_requests for update
  to authenticated
  using (
    customer_id = (select auth.uid())
    or app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = service_requests.provider_id
        and pp.user_id = (select auth.uid())
    )
  )
  with check (
    customer_id = (select auth.uid())
    or app_private.is_admin()
    or exists (
      select 1 from public.provider_profiles pp
      where pp.id = service_requests.provider_id
        and pp.user_id = (select auth.uid())
    )
  );

-- 8. request_status_history policies
drop policy if exists "request_history_select_participant_or_admin" on public.request_status_history;
create policy "request_history_select_participant_or_admin"
  on public.request_status_history for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.service_requests sr
      where sr.id = request_status_history.request_id
        and (
          sr.customer_id = (select auth.uid())
          or exists (
            select 1 from public.provider_profiles pp
            where pp.id = sr.provider_id
              and pp.user_id = (select auth.uid())
          )
        )
    )
  );

drop policy if exists "request_history_insert_participant_or_admin" on public.request_status_history;
create policy "request_history_insert_participant_or_admin"
  on public.request_status_history for insert
  to authenticated
  with check (
    changed_by = (select auth.uid())
    and (
      app_private.is_admin()
      or exists (
        select 1 from public.service_requests sr
        where sr.id = request_status_history.request_id
          and (
            sr.customer_id = (select auth.uid())
            or exists (
              select 1 from public.provider_profiles pp
              where pp.id = sr.provider_id
                and pp.user_id = (select auth.uid())
            )
          )
      )
    )
  );

-- 9. request_images policies
drop policy if exists "request_images_select_participant_or_admin" on public.request_images;
create policy "request_images_select_participant_or_admin"
  on public.request_images for select
  to authenticated
  using (
    app_private.is_admin()
    or exists (
      select 1 from public.service_requests sr
      where sr.id = request_images.request_id
        and (
          sr.customer_id = (select auth.uid())
          or exists (
            select 1 from public.provider_profiles pp
            where pp.id = sr.provider_id
              and pp.user_id = (select auth.uid())
          )
        )
    )
  );

drop policy if exists "request_images_insert_customer" on public.request_images;
create policy "request_images_insert_customer"
  on public.request_images for insert
  to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and exists (
      select 1 from public.service_requests sr
      where sr.id = request_images.request_id
        and sr.customer_id = (select auth.uid())
    )
  );

drop policy if exists "request_images_delete_owner_or_admin" on public.request_images;
create policy "request_images_delete_owner_or_admin"
  on public.request_images for delete
  to authenticated
  using (uploaded_by = (select auth.uid()) or app_private.is_admin());

-- 10. reviews policies (Public read for non-hidden; insert only by customer for completed request; admin moderate)
drop policy if exists "reviews_select_public_visible" on public.reviews;
create policy "reviews_select_public_visible"
  on public.reviews for select
  to anon, authenticated
  using (is_hidden = false);

drop policy if exists "reviews_select_admin_or_author" on public.reviews;
create policy "reviews_select_admin_or_author"
  on public.reviews for select
  to authenticated
  using (customer_id = (select auth.uid()) or app_private.is_admin());

drop policy if exists "reviews_insert_eligible_customer" on public.reviews;
create policy "reviews_insert_eligible_customer"
  on public.reviews for insert
  to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1 from public.service_requests sr
      where sr.id = reviews.request_id
        and sr.customer_id = (select auth.uid())
        and sr.provider_id = reviews.provider_id
        and sr.status = 'completed'
    )
  );

drop policy if exists "reviews_update_admin_moderation" on public.reviews;
create policy "reviews_update_admin_moderation"
  on public.reviews for update
  to authenticated
  using (app_private.is_admin())
  with check (app_private.is_admin());

-- 11. saved_providers policies
drop policy if exists "saved_providers_select_own" on public.saved_providers;
create policy "saved_providers_select_own"
  on public.saved_providers for select
  to authenticated
  using (customer_id = (select auth.uid()));

drop policy if exists "saved_providers_insert_own" on public.saved_providers;
create policy "saved_providers_insert_own"
  on public.saved_providers for insert
  to authenticated
  with check (customer_id = (select auth.uid()));

drop policy if exists "saved_providers_delete_own" on public.saved_providers;
create policy "saved_providers_delete_own"
  on public.saved_providers for delete
  to authenticated
  using (customer_id = (select auth.uid()));

-- 12. notifications policies
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 13. reports policies
drop policy if exists "reports_select_own_or_admin" on public.reports;
create policy "reports_select_own_or_admin"
  on public.reports for select
  to authenticated
  using (reporter_id = (select auth.uid()) or app_private.is_admin());

drop policy if exists "reports_insert_authenticated" on public.reports;
create policy "reports_insert_authenticated"
  on public.reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));

drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin"
  on public.reports for update
  to authenticated
  using (app_private.is_admin())
  with check (app_private.is_admin());

-- 14. ai_conversations & ai_messages policies
drop policy if exists "ai_conversations_own" on public.ai_conversations;
create policy "ai_conversations_own"
  on public.ai_conversations for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "ai_messages_own" on public.ai_messages;
create policy "ai_messages_own"
  on public.ai_messages for all
  to authenticated
  using (
    exists (
      select 1 from public.ai_conversations ac
      where ac.id = ai_messages.conversation_id
        and ac.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.ai_conversations ac
      where ac.id = ai_messages.conversation_id
        and ac.user_id = (select auth.uid())
    )
  );

-- 15. admin_audit_log policies
drop policy if exists "audit_log_select_admin" on public.admin_audit_log;
create policy "audit_log_select_admin"
  on public.admin_audit_log for select
  to authenticated
  using (app_private.is_admin());

drop policy if exists "audit_log_insert_admin" on public.admin_audit_log;
create policy "audit_log_insert_admin"
  on public.admin_audit_log for insert
  to authenticated
  with check (admin_id = (select auth.uid()) and app_private.is_admin());

-- ============================================================================
-- 11. Storage Buckets & Policies
-- avatars (public read, owner write in own folder)
-- provider-portfolio (private bucket; readable publicly ONLY when provider is approved & published, or by owner/admin)
-- request-images (private bucket; readable ONLY by request customer, assigned provider, or admin)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('provider-portfolio', 'provider-portfolio', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('request-images', 'request-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- avatars policies (path convention: <user_id>/<filename>)
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "avatars_owner_insert" on storage.objects;
create policy "avatars_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avatars_owner_update" on storage.objects;
create policy "avatars_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avatars_owner_delete" on storage.objects;
create policy "avatars_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or app_private.is_admin())
  );

-- provider-portfolio policies (path convention: <user_id>/<filename>)
drop policy if exists "portfolio_storage_public_approved_read" on storage.objects;
create policy "portfolio_storage_public_approved_read"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'provider-portfolio'
    and exists (
      select 1 from public.provider_profiles pp
      where pp.user_id::text = (storage.foldername(name))[1]
        and pp.approval_status = 'approved'
        and pp.is_published = true
    )
  );

drop policy if exists "portfolio_storage_owner_or_admin_read" on storage.objects;
create policy "portfolio_storage_owner_or_admin_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'provider-portfolio'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or app_private.is_admin()
    )
  );

drop policy if exists "portfolio_storage_owner_insert" on storage.objects;
create policy "portfolio_storage_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'provider-portfolio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "portfolio_storage_owner_update" on storage.objects;
create policy "portfolio_storage_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'provider-portfolio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'provider-portfolio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "portfolio_storage_owner_or_admin_delete" on storage.objects;
create policy "portfolio_storage_owner_or_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'provider-portfolio'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or app_private.is_admin()
    )
  );

-- request-images policies (path convention: <request_id>/<filename>)
drop policy if exists "request_images_storage_authorized_read" on storage.objects;
create policy "request_images_storage_authorized_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'request-images'
    and (
      app_private.is_admin()
      or exists (
        select 1 from public.service_requests sr
        where sr.id::text = (storage.foldername(name))[1]
          and (
            sr.customer_id = (select auth.uid())
            or exists (
              select 1 from public.provider_profiles pp
              where pp.id = sr.provider_id
                and pp.user_id = (select auth.uid())
            )
          )
      )
    )
  );

drop policy if exists "request_images_storage_customer_insert" on storage.objects;
create policy "request_images_storage_customer_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'request-images'
    and exists (
      select 1 from public.service_requests sr
      where sr.id::text = (storage.foldername(name))[1]
        and sr.customer_id = (select auth.uid())
    )
  );

drop policy if exists "request_images_storage_customer_or_admin_delete" on storage.objects;
create policy "request_images_storage_customer_or_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'request-images'
    and (
      app_private.is_admin()
      or exists (
        select 1 from public.service_requests sr
        where sr.id::text = (storage.foldername(name))[1]
          and sr.customer_id = (select auth.uid())
      )
    )
  );

-- ============================================================================
-- Platform Taxonomy: Active Service Categories (No fake providers or reviews)
-- ============================================================================

insert into public.service_categories (name, slug, description, icon, is_active, sort_order)
values
  ('Electrician', 'electrician', 'Wiring, circuit breakers, UPS/inverter setup, lighting, fans, and fault diagnosis.', 'zap', true, 1),
  ('Plumber', 'plumber', 'Pipe leaks, water motors, geysers, bathroom fittings, drainage, and tank repairs.', 'droplets', true, 2),
  ('AC & HVAC Mechanic', 'ac-hvac-mechanic', 'Split & inverter AC installation, gas servicing, cooling faults, and preventive maintenance.', 'wind', true, 3),
  ('Refrigerator & Washing Machine', 'refrigerator-washing-machine', 'Fridge compressor/cooling repair, automatic & semi-automatic washing machine servicing.', 'refrigerator', true, 4),
  ('Solar Technician', 'solar-technician', 'Solar panel mounting, hybrid inverter configuration, net-metering checks, and cleaning.', 'sun', true, 5),
  ('Carpenter', 'carpenter', 'Door locks, cabinets, wardrobes, kitchen woodwork, and furniture repair.', 'hammer', true, 6),
  ('Painter', 'painter', 'Interior and exterior wall painting, damp treatment, putty work, and wood polish.', 'paintbrush', true, 7),
  ('Mason & Tile Worker', 'mason-tile-worker', 'Floor and bathroom tiling, plaster repair, brickwork, waterproofing, and grouting.', 'layers', true, 8),
  ('Appliance Repair Technician', 'appliance-repair', 'Microwave, oven, water dispenser, kitchen hood, and small home appliance repair.', 'cpu', true, 9),
  ('General Handyman', 'general-handyman', 'Curtain rods, TV wall mounting, shelving, minor fixtures, and everyday household maintenance.', 'wrench', true, 10)
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  sort_order = excluded.sort_order;
