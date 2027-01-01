-- ============================================================================
-- MADADGAR MVP — Migration 02: Security Helpers, Triggers & Area Search RPC
-- ============================================================================

-- Non-exposed helper in app_private to check if current auth.uid() is an admin
create or replace function app_private.is_admin()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_role text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return false;
  end if;

  select p.role into v_role
  from public.profiles p
  where p.id = v_uid;

  return coalesce(v_role = 'admin', false);
end;
$$;

revoke all on function app_private.is_admin() from public;
grant usage on schema app_private to authenticated, anon;
grant execute on function app_private.is_admin() to authenticated;

-- Generic updated_at trigger
create or replace function app_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function app_private.touch_updated_at() from public, anon, authenticated;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function app_private.touch_updated_at();

drop trigger if exists trg_service_categories_updated_at on public.service_categories;
create trigger trg_service_categories_updated_at
  before update on public.service_categories
  for each row execute function app_private.touch_updated_at();

drop trigger if exists trg_provider_profiles_updated_at on public.provider_profiles;
create trigger trg_provider_profiles_updated_at
  before update on public.provider_profiles
  for each row execute function app_private.touch_updated_at();

drop trigger if exists trg_service_requests_updated_at on public.service_requests;
create trigger trg_service_requests_updated_at
  before update on public.service_requests
  for each row execute function app_private.touch_updated_at();

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function app_private.touch_updated_at();

drop trigger if exists trg_ai_conversations_updated_at on public.ai_conversations;
create trigger trg_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function app_private.touch_updated_at();

-- Auto-create profile row on Supabase Auth signup (never grants admin role from user_metadata)
create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'User'), '@', 1)
  );

  insert into public.profiles (id, full_name, email, role)
  values (new.id, v_name, new.email, 'customer')
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

revoke all on function app_private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- Sync email_verified flag on provider_profiles when auth.users email_confirmed_at updates
create or replace function app_private.sync_user_email_verified()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (old.email_confirmed_at is distinct from new.email_confirmed_at) then
    update public.provider_profiles
    set email_verified = (new.email_confirmed_at is not null)
    where user_id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function app_private.sync_user_email_verified() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_verified on auth.users;
create trigger on_auth_user_email_verified
  after update of email_confirmed_at on auth.users
  for each row execute function app_private.sync_user_email_verified();

-- Protect profiles privileged columns against self-assigned admin role
create or replace function app_private.protect_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Direct service_role / postgres migrations have auth.uid() = null
  if auth.uid() is not null and not app_private.is_admin() then
    if tg_op = 'INSERT' then
      if new.role = 'admin' then
        raise exception 'Cannot self-assign admin role';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.role = 'admin' and old.role <> 'admin' then
        raise exception 'Cannot self-promote to admin role';
      end if;
      if old.role = 'admin' and new.role <> 'admin' then
        raise exception 'Cannot modify admin role without admin authorization';
      end if;
      new.email := old.email;
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function app_private.protect_profile_fields() from public, anon, authenticated;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before insert or update on public.profiles
  for each row execute function app_private.protect_profile_fields();

-- Sync normalized area & geography on provider_profiles, and protect approval/rating fields
create or replace function app_private.before_write_provider_profile()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email_confirmed timestamptz;
begin
  new.normalized_city := public.normalize_area_text(new.city);
  new.normalized_locality := public.normalize_area_text(new.locality);

  if new.latitude is not null and new.longitude is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.longitude, new.latitude), 4326)::geography;
  else
    new.location := null;
  end if;

  if tg_op = 'INSERT' then
    select u.email_confirmed_at into v_email_confirmed
    from auth.users u
    where u.id = new.user_id;

    new.email_verified := (v_email_confirmed is not null);

    if auth.uid() is not null and not app_private.is_admin() then
      new.approval_status := 'pending';
      new.approval_note := null;
      new.is_published := false;
      new.average_rating := 0;
      new.review_count := 0;
      new.completed_jobs_count := 0;
    end if;
  elsif tg_op = 'UPDATE' then
    if old.availability_status is distinct from new.availability_status then
      new.availability_updated_at := now();
    end if;

    if auth.uid() is not null and not app_private.is_admin() then
      new.user_id := old.user_id;
      new.approval_status := old.approval_status;
      new.approval_note := old.approval_note;
      new.average_rating := old.average_rating;
      new.review_count := old.review_count;
      new.completed_jobs_count := old.completed_jobs_count;
      new.email_verified := old.email_verified;
      new.created_at := old.created_at;

      if new.is_published = true and old.approval_status <> 'approved' then
        new.is_published := false;
      end if;
    end if;

    if new.approval_status <> 'approved' then
      new.is_published := false;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function app_private.before_write_provider_profile() from public, anon, authenticated;

drop trigger if exists trg_before_write_provider_profile on public.provider_profiles;
create trigger trg_before_write_provider_profile
  before insert or update on public.provider_profiles
  for each row execute function app_private.before_write_provider_profile();

-- Sync normalized area & PostGIS point on provider_service_areas
create or replace function app_private.before_write_service_area()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  new.normalized_city := public.normalize_area_text(new.city);
  new.normalized_locality := public.normalize_area_text(new.locality);

  if new.latitude is not null and new.longitude is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.longitude, new.latitude), 4326)::geography;
  else
    new.location := null;
  end if;

  return new;
end;
$$;

revoke all on function app_private.before_write_service_area() from public, anon, authenticated;

drop trigger if exists trg_before_write_service_area on public.provider_service_areas;
create trigger trg_before_write_service_area
  before insert or update on public.provider_service_areas
  for each row execute function app_private.before_write_service_area();

-- Sync PostGIS point on service_requests
create or replace function app_private.before_write_service_request()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if new.latitude is not null and new.longitude is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.longitude, new.latitude), 4326)::geography;
  else
    new.location := null;
  end if;

  return new;
end;
$$;

revoke all on function app_private.before_write_service_request() from public, anon, authenticated;

drop trigger if exists trg_before_write_service_request on public.service_requests;
create trigger trg_before_write_service_request
  before insert or update on public.service_requests
  for each row execute function app_private.before_write_service_request();

-- Recalculate completed_jobs_count on provider_profiles whenever request status changes
create or replace function app_private.sync_provider_completed_jobs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider_id uuid;
begin
  v_provider_id := coalesce(new.provider_id, old.provider_id);

  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and old.status is distinct from new.status) or tg_op = 'DELETE' then
    update public.provider_profiles pp
    set completed_jobs_count = (
      select count(*)::integer
      from public.service_requests sr
      where sr.provider_id = v_provider_id
        and sr.status = 'completed'
    )
    where pp.id = v_provider_id;
  end if;

  return coalesce(new, old);
end;
$$;

revoke all on function app_private.sync_provider_completed_jobs() from public, anon, authenticated;

drop trigger if exists trg_sync_provider_completed_jobs on public.service_requests;
create trigger trg_sync_provider_completed_jobs
  after insert or update of status or delete on public.service_requests
  for each row execute function app_private.sync_provider_completed_jobs();

-- Automatically dispatch in-app notifications on request lifecycle changes
create or replace function app_private.notify_on_request_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider_user_id uuid;
  v_provider_name text;
  v_actor uuid := auth.uid();
begin
  select pp.user_id, pp.display_name
  into v_provider_user_id, v_provider_name
  from public.provider_profiles pp
  where pp.id = new.provider_id;

  if tg_op = 'INSERT' then
    if v_provider_user_id is not null then
      insert into public.notifications (user_id, type, title, body, related_request_id)
      values (
        v_provider_user_id,
        'request_created',
        'New service request received',
        'New request "' || new.title || '" in ' || new.locality || ', ' || new.city || '.',
        new.id
      );
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.status is distinct from new.status then
      if new.status = 'accepted' then
        insert into public.notifications (user_id, type, title, body, related_request_id)
        values (
          new.customer_id,
          'request_accepted',
          'Service request accepted',
          coalesce(v_provider_name, 'Your provider') || ' accepted "' || new.title || '".',
          new.id
        );
      elsif new.status = 'rejected' then
        insert into public.notifications (user_id, type, title, body, related_request_id)
        values (
          new.customer_id,
          'request_rejected',
          'Service request declined',
          coalesce(v_provider_name, 'The provider') || ' is unavailable for "' || new.title || '".',
          new.id
        );
      elsif new.status = 'in_progress' then
        insert into public.notifications (user_id, type, title, body, related_request_id)
        values (
          new.customer_id,
          'job_in_progress',
          'Job is now in progress',
          coalesce(v_provider_name, 'Your provider') || ' started work on "' || new.title || '".',
          new.id
        );
      elsif new.status = 'completed' then
        if v_provider_user_id is not null then
          insert into public.notifications (user_id, type, title, body, related_request_id)
          values (
            v_provider_user_id,
            'job_completed',
            'Job completion confirmed',
            'Completion was confirmed for "' || new.title || '".',
            new.id
          );
        end if;
      elsif new.status = 'cancelled' then
        if v_actor = new.customer_id and v_provider_user_id is not null then
          insert into public.notifications (user_id, type, title, body, related_request_id)
          values (
            v_provider_user_id,
            'request_cancelled',
            'Service request cancelled',
            'The customer cancelled "' || new.title || '".',
            new.id
          );
        else
          insert into public.notifications (user_id, type, title, body, related_request_id)
          values (
            new.customer_id,
            'request_cancelled',
            'Service request cancelled',
            'Request "' || new.title || '" was cancelled.',
            new.id
          );
        end if;
      elsif new.status = 'disputed' and v_provider_user_id is not null then
        insert into public.notifications (user_id, type, title, body, related_request_id)
        values (
          v_provider_user_id,
          'request_disputed',
          'Issue reported on job',
          'A dispute was opened on "' || new.title || '". An administrator will review it.',
          new.id
        );
      end if;
    elsif old.provider_completion_marked_at is null and new.provider_completion_marked_at is not null then
      insert into public.notifications (user_id, type, title, body, related_request_id)
      values (
        new.customer_id,
        'provider_marked_done',
        'Confirm job completion',
        coalesce(v_provider_name, 'Your provider') || ' marked "' || new.title || '" finished. Please confirm completion and leave a review.',
        new.id
      );
    end if;
  end if;

  return new;
end;
$$;

revoke all on function app_private.notify_on_request_event() from public, anon, authenticated;

drop trigger if exists trg_notify_on_request_event on public.service_requests;
create trigger trg_notify_on_request_event
  after insert or update on public.service_requests
  for each row execute function app_private.notify_on_request_event();

-- Notify provider on new verified review
create or replace function app_private.notify_on_new_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider_user_id uuid;
begin
  select pp.user_id into v_provider_user_id
  from public.provider_profiles pp
  where pp.id = new.provider_id;

  if v_provider_user_id is not null then
    insert into public.notifications (user_id, type, title, body, related_request_id)
    values (
      v_provider_user_id,
      'review_received',
      'New verified customer review',
      new.reviewer_name || ' left a ' || new.rating || '-star review on your completed job.',
      new.request_id
    );
  end if;

  return new;
end;
$$;

revoke all on function app_private.notify_on_new_review() from public, anon, authenticated;

drop trigger if exists trg_notify_on_new_review on public.reviews;
create trigger trg_notify_on_new_review
  after insert on public.reviews
  for each row execute function app_private.notify_on_new_review();

-- Validate review eligibility strictly in the database before insert
create or replace function app_private.validate_review_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req record;
  v_provider_user_id uuid;
  v_customer_name text;
begin
  select sr.id, sr.customer_id, sr.provider_id, sr.category_id, sr.status
  into v_req
  from public.service_requests sr
  where sr.id = new.request_id;

  if v_req.id is null then
    raise exception 'Referenced service request does not exist';
  end if;

  if v_req.status <> 'completed' then
    raise exception 'Reviews can only be submitted for completed requests';
  end if;

  if v_req.customer_id <> new.customer_id then
    raise exception 'Only the customer attached to the completed request can submit a review';
  end if;

  if v_req.provider_id <> new.provider_id then
    raise exception 'Review provider must match the provider assigned to the request';
  end if;

  select pp.user_id into v_provider_user_id
  from public.provider_profiles pp
  where pp.id = new.provider_id;

  if v_provider_user_id = new.customer_id then
    raise exception 'Providers cannot review their own service';
  end if;

  select p.full_name into v_customer_name
  from public.profiles p
  where p.id = new.customer_id;

  new.category_id := v_req.category_id;
  new.reviewer_name := coalesce(nullif(trim(v_customer_name), ''), 'Verified Customer');
  new.is_hidden := false;

  return new;
end;
$$;

revoke all on function app_private.validate_review_insert() from public, anon, authenticated;

drop trigger if exists trg_validate_review_insert on public.reviews;
create trigger trg_validate_review_insert
  before insert on public.reviews
  for each row execute function app_private.validate_review_insert();

-- Recalculate rating aggregates from eligible (non-hidden) reviews
create or replace function app_private.recalculate_provider_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider_id uuid;
begin
  v_provider_id := coalesce(new.provider_id, old.provider_id);

  update public.provider_profiles pp
  set
    average_rating = coalesce((
      select round(avg(r.rating)::numeric, 2)
      from public.reviews r
      where r.provider_id = v_provider_id
        and r.is_hidden = false
    ), 0),
    review_count = (
      select count(*)::integer
      from public.reviews r
      where r.provider_id = v_provider_id
        and r.is_hidden = false
    )
  where pp.id = v_provider_id;

  return coalesce(new, old);
end;
$$;

revoke all on function app_private.recalculate_provider_rating() from public, anon, authenticated;

drop trigger if exists trg_recalculate_provider_rating on public.reviews;
create trigger trg_recalculate_provider_rating
  after insert or update or delete on public.reviews
  for each row execute function app_private.recalculate_provider_rating();

-- ============================================================================
-- 9.1 Priority RPC: Area-based Provider Discovery with PostGIS & Locality Fallback
-- Runs as SECURITY INVOKER so RLS is always respected.
-- ============================================================================

create or replace function public.search_providers(
  p_category_slug text default null,
  p_city text default null,
  p_locality text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_km numeric default 15,
  p_min_rating numeric default 0,
  p_availability text default null,
  p_query text default null,
  p_sort text default 'recommended',
  p_limit integer default 12,
  p_offset integer default 0
)
returns table (
  id uuid,
  user_id uuid,
  display_name text,
  avatar_url text,
  email_verified boolean,
  headline text,
  bio text,
  years_experience integer,
  skills text[],
  indicative_price numeric,
  currency text,
  working_hours text,
  city text,
  locality text,
  nearby_landmark text,
  service_radius_km numeric,
  availability_status text,
  availability_updated_at timestamptz,
  approval_status text,
  average_rating numeric,
  review_count integer,
  completed_jobs_count integer,
  created_at timestamptz,
  distance_km double precision,
  match_type text,
  matched_areas text[],
  category_names text[],
  category_slugs text[],
  total_count bigint
)
language plpgsql
stable
security invoker
set search_path = public, extensions
as $$
declare
  v_norm_city text := case when nullif(trim(p_city), '') is not null then public.normalize_area_text(p_city) else null end;
  v_norm_locality text := case when nullif(trim(p_locality), '') is not null then public.normalize_area_text(p_locality) else null end;
  v_has_coords boolean := (p_lat is not null and p_lng is not null);
  v_user_point geography := case when p_lat is not null and p_lng is not null
    then ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
    else null end;
  v_search_radius_m double precision := greatest(coalesce(p_radius_km, 15)::double precision, 1.0) * 1000.0;
  v_safe_limit integer := least(greatest(coalesce(p_limit, 12), 1), 50);
  v_safe_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_clean_query text := nullif(trim(p_query), '');
begin
  return query
  with candidate_providers as (
    select
      pp.id,
      pp.user_id,
      pp.display_name,
      pp.avatar_url,
      pp.email_verified,
      pp.headline,
      pp.bio,
      pp.years_experience,
      pp.skills,
      pp.indicative_price,
      pp.currency,
      pp.working_hours,
      pp.city,
      pp.locality,
      pp.nearby_landmark,
      pp.service_radius_km,
      pp.availability_status,
      pp.availability_updated_at,
      pp.approval_status,
      pp.average_rating,
      pp.review_count,
      pp.completed_jobs_count,
      pp.created_at,
      pp.updated_at,
      -- Calculate genuine minimum distance across base location & declared service area points
      case
        when v_has_coords then (
          select min(d)
          from (
            select ST_Distance(pp.location, v_user_point) / 1000.0 as d
            where pp.location is not null
              and ST_DWithin(pp.location, v_user_point, least(v_search_radius_m, pp.service_radius_km::double precision * 1000.0))
            union all
            select ST_Distance(psa.location, v_user_point) / 1000.0 as d
            from public.provider_service_areas psa
            where psa.provider_id = pp.id
              and psa.location is not null
              and ST_DWithin(psa.location, v_user_point, least(v_search_radius_m, psa.service_radius_km::double precision * 1000.0))
          ) dist_candidates
        )
        else null
      end as calc_distance_km,
      -- Exact normalized locality match against base or declared service areas
      (
        v_norm_locality is not null and (
          (
            (v_norm_city is null or pp.normalized_city = v_norm_city)
            and pp.normalized_locality = v_norm_locality
          )
          or exists (
            select 1
            from public.provider_service_areas psa
            where psa.provider_id = pp.id
              and (v_norm_city is null or psa.normalized_city = v_norm_city)
              and psa.normalized_locality = v_norm_locality
          )
        )
      ) as is_exact_locality,
      -- City match against base or declared service areas
      (
        v_norm_city is not null and (
          pp.normalized_city = v_norm_city
          or exists (
            select 1
            from public.provider_service_areas psa
            where psa.provider_id = pp.id
              and psa.normalized_city = v_norm_city
          )
        )
      ) as is_city_match,
      -- Aggregated service areas for transparent display
      coalesce((
        select array_agg(distinct (psa.locality || ', ' || psa.city))
        from public.provider_service_areas psa
        where psa.provider_id = pp.id
      ), array[pp.locality || ', ' || pp.city]) as all_areas,
      -- Aggregated active categories
      coalesce((
        select array_agg(sc.name order by sc.sort_order)
        from public.provider_categories pc
        join public.service_categories sc on sc.id = pc.category_id and sc.is_active = true
        where pc.provider_id = pp.id
      ), '{}'::text[]) as cat_names,
      coalesce((
        select array_agg(sc.slug order by sc.sort_order)
        from public.provider_categories pc
        join public.service_categories sc on sc.id = pc.category_id and sc.is_active = true
        where pc.provider_id = pp.id
      ), '{}'::text[]) as cat_slugs
    from public.provider_profiles pp
    where pp.approval_status = 'approved'
      and pp.is_published = true
      and pp.average_rating >= coalesce(p_min_rating, 0)
      and (
        p_availability is null
        or p_availability = 'all'
        or pp.availability_status = p_availability
      )
      and (
        p_category_slug is null
        or p_category_slug = ''
        or exists (
          select 1
          from public.provider_categories pc
          join public.service_categories sc on sc.id = pc.category_id
          where pc.provider_id = pp.id
            and sc.slug = p_category_slug
            and sc.is_active = true
        )
      )
      and (
        v_clean_query is null
        or pp.display_name ilike '%' || v_clean_query || '%'
        or pp.headline ilike '%' || v_clean_query || '%'
        or exists (
          select 1
          from unnest(pp.skills) sk
          where sk ilike '%' || v_clean_query || '%'
        )
      )
  ),
  filtered_providers as (
    select
      cp.*,
      case
        when cp.is_exact_locality and cp.calc_distance_km is not null then 'nearby_and_locality'
        when cp.calc_distance_km is not null then 'within_radius'
        when cp.is_exact_locality then 'exact_locality'
        when cp.is_city_match and v_norm_locality is null then 'city_match'
        when not v_has_coords and v_norm_city is null and v_norm_locality is null then 'directory'
        else 'outside'
      end as resolved_match_type
    from candidate_providers cp
  ),
  eligible_providers as (
    select *
    from filtered_providers fp
    where fp.resolved_match_type <> 'outside'
  )
  select
    ep.id,
    ep.user_id,
    ep.display_name,
    ep.avatar_url,
    ep.email_verified,
    ep.headline,
    ep.bio,
    ep.years_experience,
    ep.skills,
    ep.indicative_price,
    ep.currency,
    ep.working_hours,
    ep.city,
    ep.locality,
    ep.nearby_landmark,
    ep.service_radius_km,
    ep.availability_status,
    ep.availability_updated_at,
    ep.approval_status,
    ep.average_rating,
    ep.review_count,
    ep.completed_jobs_count,
    ep.created_at,
    ep.calc_distance_km as distance_km,
    ep.resolved_match_type as match_type,
    ep.all_areas as matched_areas,
    ep.cat_names as category_names,
    ep.cat_slugs as category_slugs,
    count(*) over() as total_count
  from eligible_providers ep
  order by
    -- Primary sort override when user explicitly chooses a sort mode
    case when p_sort = 'nearest' then coalesce(ep.calc_distance_km, 999999.0) else null end asc nulls last,
    case when p_sort = 'highest_rated' then ep.average_rating else null end desc nulls last,
    case when p_sort = 'most_reviewed' then ep.review_count else null end desc nulls last,
    case when p_sort = 'recently_active' then ep.availability_updated_at else null end desc nulls last,
    -- Deterministic Priority 1 & 2 ranking (Area match -> Availability -> Distance -> Trust/Ratings)
    case
      when ep.resolved_match_type = 'nearby_and_locality' then 1
      when ep.resolved_match_type = 'exact_locality' then 2
      when ep.resolved_match_type = 'within_radius' then 3
      when ep.resolved_match_type = 'city_match' then 4
      else 5
    end asc,
    case
      when ep.availability_status = 'available' then 1
      when ep.availability_status = 'busy' then 2
      else 3
    end asc,
    coalesce(ep.calc_distance_km, 999999.0) asc,
    ep.average_rating desc,
    ep.review_count desc,
    ep.completed_jobs_count desc,
    ep.created_at desc
  limit v_safe_limit
  offset v_safe_offset;
end;
$$;

grant execute on function public.search_providers(
  text, text, text, double precision, double precision, numeric, numeric, text, text, text, integer, integer
) to anon, authenticated;
