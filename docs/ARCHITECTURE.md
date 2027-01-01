# Madadgar — System Architecture

## 1. Unified Full-Stack Next.js Architecture
Madadgar runs as a single Next.js 16 App Router application deployed on Vercel (Fluid Compute Node.js runtime):
- **Server Components (default):** Public landing page (`/`), service categories (`/services`, `/services/[slug]`), area search (`/search`), provider trust profiles (`/providers/[id]`), and role-protected dashboards (`/dashboard/*`, `/provider/*`, `/admin/*`).
- **Client Components (interactive islands only):** Area search filter bar with optional browser geolocation, dynamic OpenStreetMap/Leaflet pin selector, multi-file uploaders, request status transition panel, and floating `Madadgar Assistant`.
- **Route Handlers (`app/api/*`):** JSON and multipart endpoints for provider discovery, profile/service-area persistence, portfolio & request photo uploads, validated status transitions, reviews, saved providers, notifications, reports, admin moderation, health check, and OpenRouter AI chat.

## 2. Authentication & Multi-Layer Authorization
- **Session Management:** `@supabase/ssr` cookie-based sessions refreshed in `proxy.ts` using `supabase.auth.getClaims()`.
- **Server Verification:** Protected pages and API routes call `supabase.auth.getUser()` to verify user identity against Supabase Auth and load the user's `public.profiles` role.
- **Database Enforcement (RLS + Triggers):**
  - Every table in `public` has Row Level Security enabled.
  - `public.profiles` is never publicly selectable, preventing enumeration of emails or private phone numbers.
  - Triggers (`trg_protect_profile_fields` and `trg_before_write_provider_profile`) block non-admin users from self-assigning `role = 'admin'`, self-approving provider profiles, or modifying `average_rating`, `review_count`, and `completed_jobs_count`.

## 3. Database Relationships & Area Search
- `profiles (1) ── (0..1) provider_profiles`
- `provider_profiles (1) ── (N) provider_service_areas` (normalized city/locality + optional PostGIS `geography(Point, 4326)` + `service_radius_km`)
- `provider_profiles (M) ── (N) service_categories` (via `provider_categories`)
- `provider_profiles (1) ── (N) provider_portfolio`
- `service_requests` links `customer_id -> profiles`, `provider_id -> provider_profiles`, and `category_id -> service_categories`, with child tables `request_images`, `request_status_history`, and `reviews (1:1 unique on request_id)`.
- **`public.search_providers` RPC (`SECURITY INVOKER`):** Combines GiST-indexed PostGIS `ST_DWithin` / `ST_Distance` (only when real coordinates exist) with normalized locality/city matching, ranking exact area matches and available workers ahead of secondary rating signals.

## 4. Request Lifecycle & Dual-Step Completion
1. Customer creates a `pending` request (with up to 5 validated JPEG/PNG/WebP images).
2. Assigned provider transitions `pending -> accepted` (or `rejected`); customer may cancel while `pending`.
3. Provider transitions `accepted -> in_progress`, then executes `mark_work_done` (`provider_completion_marked_at` timestamped while remaining `in_progress`).
4. Customer inspects the repair and executes `confirm_completion`, moving the job to `completed` (`customer_completion_confirmed_at`) and updating `completed_jobs_count` via trigger.
5. Once `completed`, the customer is eligible to post **one** `1–5` star review, which triggers automatic recalculation of `average_rating` and `review_count` from non-hidden reviews.

## 5. File Storage Privacy
- `avatars`: Public read; authenticated users can write only inside `<auth.uid()>/*`.
- `provider-portfolio`: Private bucket; objects are readable publicly only when the owning `provider_profiles` row is `approved` and `is_published = true` (served via short-lived signed URLs), or by the owner/admin.
- `request-images`: Private bucket; objects under `<request_id>/*` are accessible strictly to the request customer, assigned provider, and admin.

## 6. OpenRouter AI Flow
- Browser sends `{ message, history, conversationId }` to `POST /api/ai/chat`.
- Server enforces sliding-window rate limits, validates input length via Zod, injects active category slugs into the safety system prompt, and calls `https://openrouter.ai/api/v1/chat/completions` using server-only `OPENROUTER_API_KEY` and `OPENROUTER_MODEL`.
- No database secrets, private phone numbers, or request photos are ever sent to OpenRouter.
