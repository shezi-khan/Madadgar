-- ============================================================================
-- MADADGAR MVP — Migration 01: Core Schema, Constraints, PostGIS & Indexes
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists postgis with schema extensions;

create schema if not exists app_private;

-- Utility function to normalize city/locality strings deterministically
create or replace function public.normalize_area_text(input_text text)
returns text
language sql
immutable
strict
set search_path = ''
as $$
  select lower(trim(regexp_replace(input_text, '\s+', ' ', 'g')));
$$;

-- 8.1 profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  email text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'provider', 'admin')),
  city text,
  locality text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'ur', 'roman_ur')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8.2 service_categories
create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null,
  description text,
  icon text not null default 'wrench',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8.3 provider_profiles
create table if not exists public.provider_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  email_verified boolean not null default false,
  headline text not null default '',
  bio text not null default '',
  years_experience integer not null default 0 check (years_experience >= 0 and years_experience <= 70),
  skills text[] not null default '{}',
  indicative_price numeric(12, 2) check (indicative_price is null or indicative_price >= 0),
  currency text not null default 'PKR',
  working_hours text,
  country text not null default 'Pakistan',
  city text not null,
  locality text not null,
  normalized_city text not null default '',
  normalized_locality text not null default '',
  nearby_landmark text,
  service_radius_km numeric(6, 2) not null default 10 check (service_radius_km > 0 and service_radius_km <= 100),
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  location extensions.geography(Point, 4326),
  availability_status text not null default 'available' check (availability_status in ('available', 'busy', 'unavailable')),
  availability_updated_at timestamptz not null default now(),
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected', 'suspended')),
  approval_note text,
  is_published boolean not null default false,
  average_rating numeric(3, 2) not null default 0 check (average_rating >= 0 and average_rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  completed_jobs_count integer not null default 0 check (completed_jobs_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9.1 provider_service_areas (Multi-locality normalized service areas)
create table if not exists public.provider_service_areas (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  country text not null default 'Pakistan',
  city text not null,
  locality text not null,
  normalized_city text not null default '',
  normalized_locality text not null default '',
  nearby_landmark text,
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  location extensions.geography(Point, 4326),
  service_radius_km numeric(6, 2) not null default 10 check (service_radius_km > 0 and service_radius_km <= 100),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint provider_service_areas_unique_locality unique (provider_id, normalized_city, normalized_locality)
);

-- 8.4 provider_categories
create table if not exists public.provider_categories (
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  category_id uuid not null references public.service_categories(id) on delete cascade,
  primary key (provider_id, category_id)
);

-- 8.5 provider_portfolio
create table if not exists public.provider_portfolio (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  image_path text not null,
  caption text,
  created_at timestamptz not null default now()
);

-- 8.6 service_requests
create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.provider_profiles(id) on delete restrict,
  category_id uuid not null references public.service_categories(id) on delete restrict,
  title text not null,
  description text not null,
  city text not null,
  locality text not null,
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  location extensions.geography(Point, 4326),
  preferred_date date,
  preferred_time text,
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled', 'disputed')
  ),
  provider_completion_marked_at timestamptz,
  customer_completion_confirmed_at timestamptz,
  cancellation_reason text,
  dispute_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. request_status_history
create table if not exists public.request_status_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  old_status text,
  new_status text not null,
  note text,
  created_at timestamptz not null default now()
);

-- 8.7 request_images
create table if not exists public.request_images (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- 8.8 reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique not null references public.service_requests(id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  category_id uuid references public.service_categories(id) on delete set null,
  reviewer_name text not null default 'Verified Customer',
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text,
  is_hidden boolean not null default false,
  moderation_reason text,
  moderated_by uuid references public.profiles(id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8.9 saved_providers
create table if not exists public.saved_providers (
  customer_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (customer_id, provider_id)
);

-- 8.10 notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  related_request_id uuid references public.service_requests(id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8.11 reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid references public.provider_profiles(id) on delete set null,
  request_id uuid references public.service_requests(id) on delete set null,
  review_id uuid references public.reviews(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved', 'dismissed')),
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8.12 ai_conversations & ai_messages
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Madadgar Assistant',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- 8.13 admin_audit_log
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete restrict,
  action text not null,
  target_type text not null,
  target_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Indexes (B-tree for FK/filters, GiST for PostGIS geography)
-- ============================================================================

create index if not exists idx_profiles_role on public.profiles(role);

create index if not exists idx_service_categories_active_sort
  on public.service_categories(is_active, sort_order);

create index if not exists idx_provider_profiles_discovery
  on public.provider_profiles(approval_status, is_published, availability_status);

create index if not exists idx_provider_profiles_normalized_area
  on public.provider_profiles(normalized_city, normalized_locality);

create index if not exists idx_provider_profiles_rating
  on public.provider_profiles(average_rating desc, review_count desc);

create index if not exists idx_provider_profiles_location_gist
  on public.provider_profiles using gist (location);

create index if not exists idx_provider_service_areas_provider
  on public.provider_service_areas(provider_id);

create index if not exists idx_provider_service_areas_normalized
  on public.provider_service_areas(normalized_city, normalized_locality);

create index if not exists idx_provider_service_areas_location_gist
  on public.provider_service_areas using gist (location);

create index if not exists idx_provider_categories_category
  on public.provider_categories(category_id);

create index if not exists idx_provider_portfolio_provider
  on public.provider_portfolio(provider_id, created_at desc);

create index if not exists idx_service_requests_customer
  on public.service_requests(customer_id, created_at desc);

create index if not exists idx_service_requests_provider
  on public.service_requests(provider_id, status, created_at desc);

create index if not exists idx_service_requests_category
  on public.service_requests(category_id);

create index if not exists idx_service_requests_status
  on public.service_requests(status, created_at desc);

create index if not exists idx_service_requests_location_gist
  on public.service_requests using gist (location);

create index if not exists idx_request_status_history_request
  on public.request_status_history(request_id, created_at asc);

create index if not exists idx_request_images_request
  on public.request_images(request_id);

create index if not exists idx_reviews_provider_visible
  on public.reviews(provider_id, is_hidden, created_at desc);

create index if not exists idx_reviews_customer
  on public.reviews(customer_id);

create index if not exists idx_saved_providers_provider
  on public.saved_providers(provider_id);

create index if not exists idx_notifications_user_unread
  on public.notifications(user_id, read_at, created_at desc);

create index if not exists idx_reports_status
  on public.reports(status, created_at desc);

create index if not exists idx_reports_reporter
  on public.reports(reporter_id);

create index if not exists idx_ai_conversations_user
  on public.ai_conversations(user_id, updated_at desc);

create index if not exists idx_ai_messages_conversation
  on public.ai_messages(conversation_id, created_at asc);

create index if not exists idx_admin_audit_log_created
  on public.admin_audit_log(created_at desc);
