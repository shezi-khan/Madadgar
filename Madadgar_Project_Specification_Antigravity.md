# MADADGAR --- Complete MVP Project Specification

**Project type:** Location-based home and technical services
marketplace\
**Purpose:** Antigravity IDE implementation brief\
**Document version:** 1.1 (Next.js full-stack + area-search and trust priority)\
**Target:** Fully functional, publicly deployed MVP with persistent
database operations and OpenRouter-powered AI assistant

------------------------------------------------------------------------

## 1. Project objective

Build **Madadgar**, a responsive web platform that connects people who
need technical or home services with nearby, independent service
providers.

Examples of service categories: - Plumber - Electrician - AC / HVAC
mechanic - Refrigerator and washing-machine technician - Carpenter -
Painter - Mason / tile worker - Solar technician - Appliance repair
technician - General handyman - Other configurable technical services

A customer can discover providers based on their current area or a
manually selected locality, review provider profiles, ratings and
completed-work evidence, submit a service request with a description and
photos, communicate about the request, and confirm completion.

A worker can register, create a professional profile, select categories
and service areas, upload portfolio photographs, receive and manage
requests, update job progress, and build a trustworthy rating based on
completed work.

Madadgar must be a working marketplace. Do not deliver a static
prototype. All important forms, buttons, filters, authentication,
database operations, uploads, job state transitions, ratings, and AI
chat must work end to end.

## 2. Product principles

1.  **Trust first:** Show clear profile information, completed jobs,
    customer feedback, and transparent status.
2.  **Local discovery:** Prioritize providers who serve the customer's
    selected area and are available.
3.  **Privacy:** Never expose a worker's or customer's exact home
    address or private phone number publicly.
4.  **Verified reviews:** Only a customer with a completed job can rate
    that provider for that job.
5.  **Real persistence:** Store application data in the database and
    uploaded images in object storage.
6.  **Safe AI:** The chatbot helps users understand categories, prepare
    a request, and use Madadgar. It must not pretend to verify a worker,
    guarantee safety, or make bookings without user confirmation.
7.  **Mobile-first:** The main customer journey must be easy to complete
    on a mobile phone.

## 3. Recommended technology stack

Use this stack as the required baseline. The user already has Supabase and Vercel accounts. Build the frontend and backend in ONE Next.js application. Do not create a separate Express, Laravel, PHP, Python, or other backend service. Do not introduce a second framework unnecessarily.

  -----------------------------------------------------------------------
  Layer                               Technology
  ----------------------------------- -----------------------------------
  Full-stack framework                Next.js (App Router), latest stable
                                      version

  Language                            TypeScript, strict mode

  UI                                  Tailwind CSS + shadcn/ui (or
                                      accessible equivalent)

  Forms and validation                React Hook Form + Zod

  Database                            Supabase PostgreSQL

  Authentication                      Supabase Auth (email/password;
                                      email verification)

  File storage                        Supabase Storage

  Server/API                          Next.js Route Handlers and Server
                                      Actions where appropriate

  Geospatial search                   PostgreSQL + PostGIS, with locality
                                      fallback

  Maps                                Leaflet or MapLibre with
                                      OpenStreetMap tiles

  AI                                  OpenRouter API, called only from
                                      server-side code

  Deployment                          Vercel for the Next.js app;
                                      Supabase hosted project for
                                      DB/Auth/Storage

  Testing                             Vitest or Jest, React Testing
                                      Library, Playwright

  Version control                     Git + GitHub
  -----------------------------------------------------------------------

**Important implementation rules** - Never expose `OPENROUTER_API_KEY`,
Supabase service-role key, or other secrets in browser code. - Use
Supabase publishable/anon key only where appropriate; enforce Row Level
Security (RLS). - All privileged database operations must run on the
server. - Use migrations checked into the repository. Do not rely on
manual-only dashboard edits. - Keep the application deployable with
environment variables and documented setup steps. - Use a currently
supported OpenRouter model configured through an environment variable.
Do not hard-code a model name throughout the codebase.



## 3.1 Mandatory architecture decision: Next.js for frontend and backend

Madadgar must use **one Next.js codebase** for the complete web application.

- **Frontend:** Next.js App Router pages, layouts, React components, client components only where interaction requires them, Tailwind CSS and accessible UI components.
- **Backend:** Next.js Route Handlers under `app/api`, Server Actions for appropriate form mutations, and server-only modules for database access, authorization, business rules and OpenRouter calls.
- **Database and identity services:** The user's existing Supabase account/project, using PostgreSQL, Supabase Auth and Supabase Storage.
- **Hosting:** The user's existing Vercel account for the Next.js application.
- **No separate backend deployment:** Do not build or deploy a second API server. Supabase is the managed database/auth/storage service; Next.js contains Madadgar's application backend.

Use the Supabase SSR-supported authentication pattern for Next.js. Create separate browser and server Supabase clients. Use secure cookies/session refresh according to the current Supabase SSR guidance. Server-side data access must verify the authenticated user and permissions. Never trust a user ID, role, provider ID, price, rating, or status supplied by the browser without checking it on the server.

### Existing account setup

The user already has Supabase and Vercel accounts. Do not instruct the user to register new accounts.

1. Inspect the existing project workspace and identify whether a Supabase project is already configured.
2. If a project exists, preserve it and inspect its current schema and configuration before proposing migrations. Do not run destructive resets such as `db reset`, `migrate:fresh`, or dropping tables against an existing project.
3. If no project is linked, ask the user to select/create a project inside their existing Supabase account and provide the project URL and client key through secure environment configuration.
4. Connect the GitHub repository to the user's existing Vercel account, or use the existing Vercel project if already configured.
5. Configure environment variables in Vercel Project Settings for Preview and Production separately.
6. Apply migrations to the intended Supabase project only after reviewing the migration plan and confirming the target environment.
7. Verify the production app against the production Supabase project after deployment.

Never ask the user to paste secret service-role keys or OpenRouter keys into source code, chat messages, screenshots, or GitHub. The user should add secrets directly to local environment files and Vercel environment settings. `.env.local` must be git-ignored.

### Next.js implementation boundaries

- Use Server Components by default for data-driven pages and public provider profiles.
- Use Client Components only for interactive elements such as filters, maps, upload progress, dialogs and the AI chat panel.
- Use Route Handlers for public/search APIs, AI chat, upload authorization and status changes where a clear HTTP endpoint is useful.
- Use Server Actions for secure form submissions where appropriate.
- Keep Supabase service-role/secret credentials in server-only modules and use them only for narrowly scoped administrative operations.
- Prefer the authenticated user's Supabase session plus RLS for normal user operations.
- Never expose private server modules or secrets through `NEXT_PUBLIC_*` variables.
- Do not duplicate the same business rules in both client and server code. Server-side validation and authorization are authoritative.
- Add loading, error, empty and success states to all asynchronous UI.

## 3.2 Product differentiation: two top priorities

The two defining Madadgar capabilities are:

1. **Reliable area-based provider discovery** — a customer should be able to find a suitable worker who genuinely serves the selected locality, even when the customer is new to that area.
2. **A transparent worker trust and rating system** — customers should be able to judge providers using completed-job evidence, verified customer reviews, profile completeness and clear approval labels rather than an unexplained star score.

These are not optional future enhancements. Build and test them as first-class MVP functionality. The landing page, search experience, provider profile and database design must make these capabilities prominent.


## 4. Roles and permissions

### 4.1 Guest

-   View landing page, service categories, public provider profiles and
    public reviews.
-   Search providers by category and area.
-   Use the AI assistant within configured rate limits.
-   Must sign in to submit a service request, save a provider, or post a
    review.

### 4.2 Customer

-   All guest capabilities.
-   Manage own customer profile.
-   Create and view own service requests.
-   Upload request photographs.
-   Select a provider and submit a request.
-   View request status and job history.
-   Cancel a request before it is accepted, subject to clear status
    rules.
-   Mark an accepted job as completed or raise a problem.
-   Review a provider after a completed job.
-   Save/favourite providers.

### 4.3 Service provider (worker)

-   Create and edit own provider profile.
-   Select one or more service categories.
-   Add skills, experience, description, indicative pricing, working
    hours and service radius.
-   Set service locality and approximate service location.
-   Upload portfolio/work photographs.
-   Set availability (available / unavailable).
-   Receive, accept, reject and manage incoming requests.
-   Update job progress using allowed status transitions.
-   View own ratings and customer reviews.
-   Cannot create or edit reviews for themselves.

### 4.4 Admin

Implement a protected admin role. Admin access must never be granted
through public signup or a client-side role selector. - View users,
providers, requests, reports and reviews. - Approve, suspend or
reactivate provider profiles. - Manage service categories. - Remove
inappropriate images/reviews and handle reports. - View basic platform
metrics. - Record moderation actions in an audit log.

For the MVP, admin role assignment must be done through a secure
server-side seed or direct trusted Supabase administration, never by
accepting a role from the signup request.

## 5. Main user journeys

### 5.1 Customer finds a nearby worker

1.  Customer opens Madadgar.
2.  Selects a service category, e.g. Electrician.
3.  Allows browser location access or manually selects city,
    area/locality and optional map point.
4.  Search results show providers who serve that area, sorted by
    distance where coordinates are available, then rating and relevant
    activity.
5.  Customer opens a profile and checks skills, experience, portfolio,
    completed jobs, rating, reviews, service areas and availability.
6.  Customer presses **Request Service**.
7.  Customer enters task title, detailed problem, preferred date/time,
    locality, and uploads optional photographs.
8.  Customer chooses the provider and submits.
9.  Provider receives an in-app notification and sees the request in
    their dashboard.
10. Provider accepts or rejects. Customer sees the updated status.
11. Provider updates progress. Customer can view the status timeline.
12. After work is completed, customer confirms completion and leaves a
    star rating and written review.

### 5.2 Worker joins Madadgar

1.  Worker registers and verifies email.
2.  Selects **Join as a Service Provider**.
3.  Completes profile: name, profile photo, bio, categories, skills,
    experience, service area, radius, availability and optional
    indicative pricing.
4.  Uploads genuine work/portfolio photographs.
5.  Submits profile for admin approval if approval is enabled.
6.  Once approved and active, profile appears in search.
7.  Worker receives requests and manages them through the dashboard.

### 5.3 AI assistant

1.  Visitor opens the Madadgar assistant.
2.  Assistant asks what service is needed and the user's general area if
    relevant.
3.  Assistant helps identify a suitable category and explains how to
    create a request.
4.  Assistant can guide users through platform features and trust/safety
    checks.
5.  Assistant must direct the user to the real provider search and
    request flow. It must not invent providers, ratings, availability,
    prices, or booking confirmations.

## 6. Required pages and navigation

Create a consistent responsive layout with a header, footer, mobile
navigation and clear primary actions.

### Public pages

-   `/` --- Landing page with hero search, category cards, how it works,
    trust information, featured providers (real database data only), and
    CTA for workers.
-   `/services` --- All active service categories.
-   `/services/[slug]` --- Providers for a selected category.
-   `/search` --- Search results with category, area, distance, rating,
    availability and sort filters.
-   `/providers/[id-or-slug]` --- Public provider profile and portfolio.
-   `/about` --- About Madadgar.
-   `/how-it-works` --- Customer and provider instructions.
-   `/safety` --- Safety, privacy and reporting guidance.
-   `/contact` --- Contact form or support details.
-   `/privacy` and `/terms` --- Initial clear, editable legal pages.

### Authentication

-   `/login`
-   `/register`
-   `/forgot-password`
-   `/auth/callback` --- Supabase auth callback if required.

### Customer dashboard (protected)

-   `/dashboard` --- Summary and recent requests.
-   `/dashboard/requests` --- Customer requests and filters.
-   `/dashboard/requests/[id]` --- Request details, status timeline,
    photos and permitted actions.
-   `/dashboard/saved` --- Saved providers.
-   `/dashboard/profile` --- Customer profile and preferences.

### Provider dashboard (protected)

-   `/provider/onboarding`
-   `/provider/dashboard`
-   `/provider/profile/edit`
-   `/provider/requests`
-   `/provider/requests/[id]`
-   `/provider/portfolio`
-   `/provider/reviews`
-   `/provider/settings`

### Admin (protected)

-   `/admin`
-   `/admin/providers`
-   `/admin/users`
-   `/admin/categories`
-   `/admin/requests`
-   `/admin/reviews-reports`
-   `/admin/audit-log`

### Shared component

-   Floating **Madadgar AI Assistant** available on public and
    authenticated pages. On small screens it must not cover key
    navigation or form controls.

## 7. UI and experience requirements

-   Use a professional, friendly, trustworthy visual identity.
-   Suggested visual direction: deep blue or teal as primary, warm amber
    as accent, neutral off-white backgrounds, readable dark text. Keep
    contrast accessible.
-   Use consistent spacing, typography, buttons, cards, badges, form
    fields, dialogs and loading states.
-   Use clear labels and validation messages; do not rely on placeholder
    text as the only label.
-   Provide skeleton/loading states, empty states, error states, success
    feedback and confirmation dialogs.
-   Ensure keyboard navigation, visible focus states, semantic HTML and
    accessible contrast.
-   Use responsive layouts for mobile, tablet and desktop.
-   Avoid fake statistics, fake reviews, fake provider profiles and
    placeholder buttons in the production experience.
-   Seed sample data only in a clearly identified development/demo
    environment. Never present seeded demo reviews as real customer
    reviews.
-   Display distance only when a reliable location calculation is
    available.
-   Use optimized image sizes, lazy loading and sensible upload limits.

## 8. Database design

Create SQL migrations for the following tables. Use UUID primary keys,
timestamps, foreign keys, indexes and constraints. Add `created_at` and
`updated_at` where appropriate.

### 8.1 `profiles`

-   `id` UUID primary key, references `auth.users(id)` with cascade
    delete
-   `full_name` text not null
-   `avatar_url` text nullable
-   `email` text nullable (avoid exposing publicly)
-   `phone` text nullable (private by default)
-   `role` text constrained to `customer`, `provider`, `admin`
-   `city` text nullable
-   `locality` text nullable
-   `preferred_language` text default `en`
-   `created_at`, `updated_at`

Role changes must be validated server-side. A user cannot update their
own role to `admin`.

### 8.2 `service_categories`

-   `id` UUID primary key
-   `name` text unique not null
-   `slug` text unique not null
-   `description` text nullable
-   `icon` text nullable (icon identifier, not arbitrary executable
    markup)
-   `is_active` boolean default true
-   `sort_order` integer default 0
-   timestamps

### 8.3 `provider_profiles`

-   `id` UUID primary key
-   `user_id` UUID unique references `profiles(id)`
-   `headline` text
-   `bio` text
-   `years_experience` integer check \>= 0
-   `skills` text array or normalized skill records
-   `indicative_price` numeric nullable, with currency field
-   `currency` text default `PKR`
-   `service_radius_km` numeric default 10
-   `location` geography(Point, 4326) nullable when PostGIS is enabled
-   `city` text
-   `locality` text
-   `availability_status` text constrained to `available`, `busy`,
    `unavailable`
-   `approval_status` text constrained to `pending`, `approved`,
    `rejected`, `suspended`
-   `is_published` boolean default false
-   `average_rating` numeric default 0 (maintained by trusted
    server/database logic)
-   `review_count` integer default 0
-   timestamps

Do not expose a provider's exact private home address. Use approximate
public location or locality.

### 8.4 `provider_categories`

-   `provider_id` UUID references `provider_profiles(id)`
-   `category_id` UUID references `service_categories(id)`
-   composite primary key (`provider_id`, `category_id`)

### 8.5 `provider_portfolio`

-   `id` UUID primary key
-   `provider_id` UUID references `provider_profiles(id)`
-   `image_path` text not null
-   `caption` text nullable
-   `created_at`

### 8.6 `service_requests`

-   `id` UUID primary key
-   `customer_id` UUID references `profiles(id)`
-   `provider_id` UUID references `provider_profiles(id)`
-   `category_id` UUID references `service_categories(id)`
-   `title` text not null
-   `description` text not null
-   `city` text not null
-   `locality` text not null
-   `location` geography(Point, 4326) nullable
-   `preferred_date` date nullable
-   `preferred_time` text nullable
-   `status` text constrained to `pending`, `accepted`, `rejected`,
    `in_progress`, `completed`, `cancelled`, `disputed`
-   `customer_completion_confirmed_at` timestamptz nullable
-   `provider_completion_marked_at` timestamptz nullable
-   timestamps

### 8.7 `request_images`

-   `id` UUID primary key
-   `request_id` UUID references `service_requests(id)` on delete
    cascade
-   `uploaded_by` UUID references `profiles(id)`
-   `storage_path` text not null
-   `created_at`

### 8.8 `reviews`

-   `id` UUID primary key
-   `request_id` UUID unique references `service_requests(id)`
-   `customer_id` UUID references `profiles(id)`
-   `provider_id` UUID references `provider_profiles(id)`
-   `rating` integer check between 1 and 5
-   `comment` text nullable
-   `created_at`

A review is allowed only when the request is completed, belongs to that
customer and provider, and has not already been reviewed. Enforce this
in a trusted server operation and database constraints/policies where
feasible.

### 8.9 `saved_providers`

-   `customer_id` UUID references `profiles(id)`
-   `provider_id` UUID references `provider_profiles(id)`
-   `created_at`
-   composite primary key (`customer_id`, `provider_id`)

### 8.10 `notifications`

-   `id` UUID primary key
-   `user_id` UUID references `profiles(id)`
-   `type` text
-   `title` text
-   `body` text
-   `related_request_id` UUID nullable references `service_requests(id)`
-   `read_at` timestamptz nullable
-   `created_at`

### 8.11 `reports`

-   `id` UUID primary key
-   `reporter_id` UUID references `profiles(id)`
-   `provider_id` UUID nullable references `provider_profiles(id)`
-   `request_id` UUID nullable references `service_requests(id)`
-   `reason` text not null
-   `details` text nullable
-   `status` text default `open` constrained to `open`, `under_review`,
    `resolved`, `dismissed`
-   timestamps

### 8.12 `ai_conversations` and `ai_messages` (optional but recommended)

Store authenticated user's conversation history only if necessary and
with clear privacy disclosure. Allow users to clear their history. Do
not store sensitive personal details unnecessarily. -
`ai_conversations`: id, user_id nullable, title, created_at,
updated_at - `ai_messages`: id, conversation_id, role constrained to
`user` or `assistant`, content, created_at

### 8.13 `admin_audit_log`

-   `id` UUID primary key
-   `admin_id` UUID references `profiles(id)`
-   `action` text
-   `target_type` text
-   `target_id` UUID nullable
-   `details` jsonb nullable
-   `created_at`

### Indexes and integrity

-   Index provider approval/publication/availability fields.
-   Index category relationships and request customer/provider/status
    fields.
-   Add GiST index for provider and request geography columns if PostGIS
    is enabled.
-   Add uniqueness constraints for one review per request and one saved
    provider per customer.
-   Use database constraints for rating ranges, non-negative experience
    and valid status values.
-   Use transactions for completion/review/rating updates.

## 9. Location-based search

This is a core Madadgar feature.

### Search inputs

-   Category (required or optional depending on page)
-   City
-   Locality / area
-   Optional browser geolocation permission
-   Optional radius (e.g. 5, 10, 20, 30 km)
-   Rating threshold
-   Availability
-   Sort: nearest, highest rated, most reviewed, recently active

### Search behaviour

1.  Let users choose **Use my location** or manually enter city and
    locality.
2.  If geolocation is denied or unavailable, continue with manual area
    search.
3.  Do not block search because a user declines location permission.
4.  Return only approved, published and non-suspended providers.
5.  Filter providers by category and their declared service area.
6.  If coordinates exist, calculate distance using PostGIS `ST_DWithin`
    and `ST_Distance`.
7.  If coordinates do not exist, use normalized city/locality matching
    as a fallback.
8.  Clearly label locality matches versus distance-based results.
9.  Do not fabricate coordinates or distances.
10. Provide a useful no-results state with suggestions to expand radius
    or change area.

### Pakistan locality support

-   Support Pakistan city and locality text, including Islamabad,
    Rawalpindi and other cities.
-   Do not assume the user is in a specific city. Ask for or allow
    selection of the area.
-   Store location coordinates only with user consent and explain their
    purpose.
-   Use OpenStreetMap-compatible geocoding responsibly, respecting
    provider usage policies and rate limits. For production scale,
    configure a reliable geocoding provider or maintain a locality
    dataset.
-   Do not store a public exact home address for providers.



## 9.1 Priority implementation detail: area-based discovery

Area-based search must work even when a customer is new to the neighbourhood and does not know a worker personally.

### Provider service-area onboarding
During provider onboarding, require:
- Country (default Pakistan but editable)
- City
- Area/locality
- Optional nearby landmark (not a private home address)
- Optional map pin or approximate service base
- Service radius in kilometres
- Categories the provider actually serves

Allow providers to add multiple service localities in a normalized `provider_service_areas` table rather than relying only on one free-text field. Suggested fields: `id`, `provider_id`, `city`, `locality`, `normalized_city`, `normalized_locality`, optional geography point, `service_radius_km`, `created_at`.

### Search ranking
Use a transparent, deterministic ranking approach:
1. Match requested category.
2. Match exact selected locality or provider-declared service locality.
3. If coordinates are available, include providers within their declared service radius and the customer's selected search radius.
4. Prefer providers marked available.
5. Use rating and review count as secondary ranking signals, not as a replacement for area match.
6. Apply selected filters and sort mode.

Do not rank a provider as nearby solely because their profile text contains a similar area name. Normalize locality names and use a controlled locality dataset or geocoding result where feasible. If a result is based on text locality matching rather than coordinates, label it as **Serves this area** rather than displaying a fabricated distance.

### Search result transparency
Every provider card should show:
- Provider name and profile photo
- Main service category
- Service area(s)
- Distance only when calculated from valid coordinates
- Availability status and when it was last updated, if available
- Average star rating and number of eligible reviews
- Completed Madadgar jobs count
- Profile approval label with an explanation
- A link to inspect portfolio and full reviews

Offer a manual city/area selector prominently. Location permission must be optional. Do not silently capture or persist geolocation.

### Area-search acceptance tests
- Exact locality search returns providers who declared that locality.
- Nearby search uses real coordinates and declared service radius.
- A provider outside their declared service area is not presented as a nearby match.
- Denying browser location still allows manual search.
- Empty results offer a sensible radius/area adjustment.
- Search results are paginated and filters remain usable on mobile.
- Search never displays fabricated distances, availability or provider records.

## 9.2 Priority implementation detail: worker trust and rating system

Build a **transparent trust profile**, not merely a decorative star icon.

### Public provider trust panel
Display:
- Average rating (for example, 4.7/5) calculated only from eligible reviews.
- Total number of eligible reviews.
- Completed Madadgar jobs count, derived from confirmed completed requests.
- Provider since / account age.
- Profile approval status, with a short explanation of what approval means.
- Portfolio images uploaded by the provider.
- Written customer reviews with dates and service category.
- Provider response/availability information only when reliably recorded.

Use clear labels:
- **Email verified** means the account email was verified.
- **Madadgar profile approved** means an admin reviewed the profile for platform listing.
- Do not use **background checked**, **licensed**, **certified**, or **identity verified** unless a real documented verification process has been implemented and the evidence has been checked.

### Rating rules
- Only the customer attached to a completed request can submit a review.
- The provider must be the provider assigned to that request.
- One review per request.
- Rating must be an integer from 1 to 5.
- Review submission must be protected by server authorization and database constraints.
- Average rating and review count must be calculated from eligible, non-hidden reviews.
- Do not allow providers to rate themselves or edit customer reviews.
- Admin moderation must preserve an audit trail.
- Do not display a high-rating badge for a provider with no reviews.
- Display the review count alongside every average rating to prevent misleading interpretation.

### Preventing rating manipulation
For the MVP:
- Tie every review to a unique completed request.
- Enforce one review per request in the database.
- Prevent a customer from reviewing a request they did not create.
- Prevent a provider from reviewing their own service.
- Rate-limit review submission and report abuse.
- Keep moderation actions and hidden-review reasons in the admin audit log.
- Recalculate aggregates from the reviews table or use a trusted database trigger/transaction. Never accept average rating values from the client.
- Do not permit deleting and recreating a request merely to generate repeated reviews without admin visibility.

### Trust-system acceptance tests
- A visitor can inspect the provider's rating, review count, completed jobs and portfolio.
- A customer cannot review a pending, rejected, cancelled or in-progress request.
- A customer cannot review another customer's request.
- A customer cannot submit a second review for the same request.
- A provider cannot create or modify their own review or rating aggregate.
- Rating average and count update correctly after a valid review.
- Hidden/removed reviews are excluded from public aggregates according to documented moderation rules.
- Admin approval is not misrepresented as professional certification.


## 10. Service request and job workflow

Implement and validate these status transitions:

  -----------------------------------------------------------------------
  Current status          Allowed next status     Who can perform it
  ----------------------- ----------------------- -----------------------
  pending                 accepted / rejected /   Assigned provider /
                          cancelled               customer (cancel)

  accepted                in_progress / cancelled Assigned provider /
                          / disputed              customer (dispute)

  in_progress             completed / disputed    Assigned provider /
                                                  customer (dispute)

  completed               disputed                Customer, within
                                                  configured dispute
                                                  window

  rejected                ---                     Terminal

  cancelled               ---                     Terminal

  disputed                completed / cancelled   Admin
                          (admin resolution       
                          rules)                  
  -----------------------------------------------------------------------

-   A customer can only create a request for an existing active category
    and a published provider.
-   The provider can only see requests assigned to their provider
    profile.
-   The customer can only see their own requests.
-   Every status change must be validated server-side.
-   Record status history in a `request_status_history` table
    (request_id, changed_by, old_status, new_status, note, created_at).
-   Create in-app notifications after request creation and status
    changes.
-   Do not mark a request completed solely because a provider clicked a
    button. Require provider completion marking and customer
    confirmation, or a clearly documented admin resolution flow.
-   Make cancellation and dispute rules visible to users.

## 11. File upload and storage

Use Supabase Storage buckets: - `avatars` --- profile images -
`provider-portfolio` --- provider portfolio images - `request-images`
--- customer job photographs

Requirements: - Validate file type and size on the server. - Accept
JPEG, PNG and WebP; reject executable and unsupported formats. -
Suggested limit: 5 MB per image; maximum 5 request images per request
and 12 portfolio images per provider for MVP. - Generate unique storage
paths; never trust a user-supplied path. - Apply storage policies so
users can upload only to their own permitted folders. - Request images
must be visible only to the customer, assigned provider and authorized
admin. - Public provider portfolio images may be publicly readable only
after provider approval and publication. - Support delete/replace for
the owner where appropriate. - Display upload progress and actionable
errors.

## 12. Authentication and security

-   Use Supabase Auth email/password with email verification.
-   Add password reset and secure session handling.
-   Protect dashboard routes on the server, not only by hiding
    navigation.
-   Validate every request with Zod on the server.
-   Use RLS on every user-owned table.
-   Prevent users from reading or modifying other users' private
    records.
-   Prevent customers from changing provider-only fields and providers
    from changing admin fields.
-   Prevent self-assigned admin roles.
-   Add rate limiting to login-sensitive endpoints, request creation and
    AI chat.
-   Add basic spam protection to public forms.
-   Sanitize user-generated text before rendering; rely on framework
    escaping and do not render untrusted HTML.
-   Do not log passwords, tokens, API keys, private phone numbers or
    full private addresses.
-   Configure secure headers and production HTTPS.
-   Use server-side authorization checks in addition to RLS.
-   Provide a safe error message to users; log technical detail
    server-side without secrets.

### RLS policy intent

Implement and test policies equivalent to: - Public: read active
categories and approved/published provider public fields and portfolio
images. - Authenticated user: read/update own profile, with role and
privileged fields protected. - Customer: create/read own requests and
request images; update only permitted fields/statuses. - Provider: read
requests assigned to them; update only permitted provider/job fields. -
Reviews: public read; customer can insert a review only for their own
eligible completed request; no arbitrary update/delete. - Saved
providers: customer can manage only their own saved list. -
Notifications: user can read/update only their own notifications. -
Reports: reporter can create/read own report; admins can moderate. -
Admin: privileged operations through verified admin authorization.

Do not rely on RLS policy comments alone. Add automated tests for
cross-user access denial.

## 13. OpenRouter AI chatbot

### 13.1 Functional scope

Name the assistant **Madadgar Assistant**. It should: - Explain how
Madadgar works. - Help identify the most suitable service category from
a user's described problem. - Help the customer prepare a clear job
description and photo checklist. - Explain how to compare provider
profiles, ratings, reviews and completed work. - Explain the service
request process and request statuses. - Provide basic general
troubleshooting guidance only when safe. - Recommend contacting a
qualified professional for electrical, gas, structural, refrigerant or
other hazardous work. - Respond in the language the user uses where
feasible (English or Urdu; Roman Urdu support is desirable). - Direct
users to Madadgar's real search and request pages.

### 13.2 Out-of-scope / safety boundaries

-   The AI must not invent a provider, rating, review, price, location,
    availability or completed job.
-   The AI must not claim that a provider is verified unless the
    database contains an explicit verified/approved status and the UI
    explains what that status means.
-   The AI must not diagnose dangerous electrical, gas, structural or
    appliance faults with confidence or instruct unqualified users to
    perform hazardous repairs.
-   The AI must not create, accept, cancel or complete a service request
    without explicit user action in the normal UI.
-   The AI must not ask for passwords, OTPs, payment card data or
    unnecessary sensitive information.
-   It must clearly say when it does not know something.

### 13.3 Technical integration

-   Create a server-only route: `POST /api/ai/chat`.
-   Read `OPENROUTER_API_KEY` only in server runtime.
-   Read model from `OPENROUTER_MODEL`.
-   Send requests to `https://openrouter.ai/api/v1/chat/completions`.
-   Use a configurable timeout, request-size limit and per-user/IP rate
    limit.
-   Validate input with Zod, enforce a reasonable message length, and
    reject empty prompts.
-   Never send service-role keys or private database records to
    OpenRouter.
-   Include only the minimum relevant context. Do not send private phone
    numbers, exact addresses, authentication tokens or private request
    photos.
-   Add safe error handling for rate limit, timeout, invalid key and
    provider outage.
-   Show loading state, retry action, error message and conversation
    reset.
-   Keep API key and provider integration entirely server-side.
-   Configure optional OpenRouter attribution headers using `APP_URL`
    and `APP_NAME`.

### 13.4 Suggested system prompt

Use this as a starting system prompt, then refine and test it:

> You are Madadgar Assistant, the helpful guide for the Madadgar local
> technical-services marketplace. Help users understand the platform,
> choose a relevant service category, prepare a clear service request,
> and evaluate provider profiles responsibly. Respond in the user's
> language when possible, including English, Urdu and Roman Urdu. Never
> invent providers, prices, ratings, reviews, availability, locations or
> bookings. Only the application's database-backed search results can
> establish provider facts. You cannot book or change a job; guide the
> user to the relevant application controls. For electrical, gas,
> structural, refrigerant and other hazardous work, advise the user to
> avoid dangerous DIY actions and contact a qualified professional. Do
> not request passwords, OTPs, payment details or unnecessary personal
> information. Be concise, polite, honest and clear when uncertain.

### 13.5 AI UI

-   Floating assistant button with accessible label.
-   Chat panel with message history, input, send button and close
    control.
-   Suggested prompts: "Which service do I need?", "How do I find a
    nearby electrician?", "How can I check a worker's reliability?"
-   Show a short AI disclaimer.
-   Do not imply AI advice replaces a qualified technician.

## 14. API and server functionality

Implement server endpoints or equivalent server actions. Use consistent
JSON responses and typed error handling.

  ----------------------------------------------------------------------------------------------
  Endpoint                                     Purpose                   Access
  -------------------------------------------- ------------------------- -----------------------
  `GET /api/categories`                        List active categories    Public

  `GET /api/providers`                         Search/filter providers   Public
                                               by category and area      

  `GET /api/providers/[id]`                    Public provider profile   Public

  `POST /api/provider/profile`                 Create/update own         Provider
                                               provider profile          

  `POST /api/provider/portfolio`               Add portfolio image       Provider
                                               metadata after upload     

  `DELETE /api/provider/portfolio/[id]`        Remove own portfolio item Provider

  `POST /api/requests`                         Create service request    Customer

  `GET /api/requests`                          List requests visible to  Authenticated
                                               current user              

  `GET /api/requests/[id]`                     Get authorized request    Customer / assigned
                                               detail                    provider / admin

  `PATCH /api/requests/[id]/status`            Validated status          Authorized participant
                                               transition                / admin

  `POST /api/reviews`                          Submit eligible review    Customer

  `POST /api/saved-providers`                  Save provider             Customer

  `DELETE /api/saved-providers/[providerId]`   Unsave provider           Customer

  `GET /api/notifications`                     Get own notifications     Authenticated

  `PATCH /api/notifications/[id]`              Mark own notification     Authenticated
                                               read                      

  `POST /api/reports`                          Report a                  Authenticated
                                               provider/request/review   

  `POST /api/ai/chat`                          OpenRouter chatbot        Public/authenticated
                                               response                  with limits

  `GET /api/health`                            Basic service health      Public, no secrets
                                               check                     
  ----------------------------------------------------------------------------------------------

Use pagination for provider lists, requests, reviews and admin lists.
Validate sort and filter values against allowlists. Never accept
arbitrary SQL or raw query fragments from clients.

## 15. Notifications

For MVP, implement in-app notifications stored in the database: - New
request received by provider. - Request accepted or rejected. - Job
moved to in progress. - Provider marked job completed. - Customer
confirmed completion. - New review received (optional).

Display unread count and mark-as-read action. Email notifications can be
added later; do not block MVP on an external email provider.

## 16. Ratings and trust

-   Use 1--5 stars.
-   Only allow a review after a qualifying completed request.
-   One review per request.
-   Show average rating and total review count.
-   Recalculate aggregates safely from eligible reviews, preferably with
    a database trigger or trusted transaction.
-   Show review date and relevant service category.
-   Provide report/moderation flow.
-   Do not allow providers to edit or delete customer reviews.
-   Do not display a new provider as "top rated" without meaningful
    data.
-   Do not describe basic email verification as professional
    certification or background verification.
-   If admin approval is enabled, label it accurately as "Madadgar
    profile approved" rather than implying identity, licence or skill
    certification.

## 17. Admin dashboard

Implement minimum viable moderation: - Admin-only route protection and
server-side role checks. - Provider approval queue with
profile/portfolio review. - Approve, reject, suspend and reactivate
provider. - Category create/edit/activate/deactivate. - Review and
report moderation. - Basic counts: users, active providers, pending
providers, requests by status. - Audit log for every admin action. -
Confirmation dialog for destructive or consequential actions.

## 18. Suggested project structure

Use a clean, maintainable structure similar to:

``` text
madadgar/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   ├── dashboard/
│   ├── provider/
│   ├── admin/
│   └── api/
├── components/
│   ├── layout/
│   ├── providers/
│   ├── requests/
│   ├── forms/
│   ├── ai-assistant/
│   └── ui/
├── lib/
│   ├── supabase/
│   ├── auth/
│   ├── validation/
│   ├── location/
│   ├── openrouter/
│   └── permissions/
├── types/
├── hooks/
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── tests/
├── public/
├── tests/
│   ├── unit/
│   └── e2e/
├── docs/
├── .env.example
├── README.md
└── package.json
```

Adjust to the generated Next.js structure, but keep separation between
UI, validation, database access, authorization and external services.

## 19. Environment variables

Create `.env.example` with placeholders only:

``` dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

OPENROUTER_API_KEY=
OPENROUTER_MODEL=
OPENROUTER_APP_NAME=Madadgar
OPENROUTER_SITE_URL=http://localhost:3000

# Optional geocoding/map provider configuration
NEXT_PUBLIC_MAP_TILE_URL=
GEOCODING_PROVIDER=
GEOCODING_API_KEY=
```

Use current Supabase key naming if the project is created with the newer
publishable/secret key format. Document any mapping clearly. Never
commit `.env.local`, real keys, passwords or service-role credentials.

## 20. Build phases and acceptance criteria

Antigravity must execute these phases in order. Do not mark a phase
complete until its acceptance checks pass.

### Phase 1 --- Workspace and foundation

-   Inspect the existing workspace before generating files.
-   Preserve useful existing code; do not overwrite working
    functionality without reason.
-   Initialize Next.js, TypeScript, styling, linting and formatting.
-   Create shared layout, navigation, responsive design tokens and
    reusable components.
-   Create `.env.example` and setup documentation.

**Acceptance:** App starts locally; all public routes render; no
TypeScript or build errors.

### Phase 2 --- Supabase and database

-   Create Supabase project.
-   Add migrations for all required tables, constraints, indexes and
    PostGIS setup where supported.
-   Add RLS policies and storage bucket policies.
-   Add development-only category seed data.
-   Implement typed Supabase clients for browser and server.

**Acceptance:** Migrations run successfully; database CRUD works; RLS
prevents cross-user access; uploaded files follow privacy rules.

### Phase 3 --- Authentication and profiles

-   Implement registration, login, logout, email verification and
    password reset.
-   Create profile on signup through a secure trigger or server
    workflow.
-   Implement customer profile and provider onboarding.
-   Implement role-protected dashboards.

**Acceptance:** New user can register, sign in, complete profile and
access only the correct role dashboard. A customer cannot self-promote
to provider admin or admin.

### Phase 4 --- Provider directory and location search

-   Implement category pages, provider cards and profile detail.
-   Implement manual locality search and optional browser geolocation.
-   Implement filters, sorting, pagination and no-result states.
-   Implement provider portfolio gallery and availability display.

**Acceptance:** Search returns only real database providers matching
category and service area. Manual search works without geolocation
permission.

### Phase 5 --- Service requests and uploads

-   Implement request form, image upload, provider request inbox and
    request details.
-   Implement server-validated status transitions and status history.
-   Implement in-app notifications.

**Acceptance:** Customer can create a request with photos; assigned
provider can accept/reject and update progress; customer sees persistent
status updates after refresh.

### Phase 6 --- Ratings, saved providers and reports

-   Implement completion confirmation, one review per completed request,
    rating aggregates, saved providers and reporting.
-   Add admin moderation controls.

**Acceptance:** Ineligible users cannot review; duplicate reviews are
rejected; ratings update correctly; admin actions are audited.

### Phase 7 --- OpenRouter AI assistant

-   Implement server-only OpenRouter client and `/api/ai/chat`.
-   Add rate limiting, validation, timeouts, error handling and safe
    system prompt.
-   Build responsive chat UI.
-   Add language-aware responses and test English, Urdu and Roman Urdu
    prompts.

**Acceptance:** Real message is sent to OpenRouter and a real response
is displayed. Missing/invalid API key produces a clear configuration
error, not a fake response. Key is never present in client bundle or
network requests to the browser.

### Phase 8 --- Quality assurance

-   Add unit tests for validation, permissions, status transitions and
    rating eligibility.
-   Add integration tests for core database operations.
-   Add Playwright end-to-end tests for:
    1.  Signup/login.
    2.  Provider onboarding.
    3.  Provider search by area/category.
    4.  Customer request with image.
    5.  Provider accepts and updates job.
    6.  Customer confirms completion and reviews.
    7.  AI assistant returns a real response.
    8.  Unauthorized user cannot access another user's request.
-   Test mobile viewport and keyboard navigation.
-   Fix all critical console, runtime, lint, type and build errors.

**Acceptance:** Critical flows pass in a clean environment with
documented test setup.

### Phase 9 --- Deployment

-   Create production Supabase project.
-   Apply production migrations.
-   Configure storage buckets and RLS policies.
-   Add production environment variables in Vercel.
-   Configure `NEXT_PUBLIC_APP_URL` and OpenRouter attribution URL.
-   Deploy to Vercel and verify the production build.
-   Configure a custom domain if available.
-   Test signup, email verification, search, upload, request workflow,
    ratings and AI on the live URL.
-   Add basic monitoring/logging without exposing secrets.

**Acceptance:** Public HTTPS URL works; database persists after
redeploy; uploads are accessible only according to policy; OpenRouter
assistant works in production.



### Vercel deployment specifics (existing user account)

- Deploy the Next.js repository through the user's existing Vercel account.
- Set the correct Next.js project root and build settings; do not add a custom backend deployment.
- Add all required environment variables in Vercel for Development, Preview and Production as appropriate.
- Set `NEXT_PUBLIC_APP_URL` and OpenRouter attribution URL to the real production domain after it is known.
- Configure Supabase Auth Site URL and allowed redirect URLs for localhost, Vercel preview (where appropriate) and the production domain.
- Confirm that server-only variables are not prefixed with `NEXT_PUBLIC_`.
- Run a production build and smoke tests after each production deployment.
- Confirm that Vercel deployment can access Supabase and OpenRouter without exposing secrets to the browser.
- Use Vercel preview deployments for testing changes before production.
- Never mark deployment complete based only on a successful Vercel build; test real authentication, database reads/writes, uploads, search and AI responses on the live domain.


## 21. Required documentation and final submission

Generate and maintain:

### `README.md`

Must include: - Project overview and screenshots. - Features for
customers, providers and admins. - Technology stack. - Local setup
instructions. - Environment variables. - Supabase setup and migration
commands. - OpenRouter setup and model configuration. - Development and
production commands. - Testing instructions. - Deployment
instructions. - Known MVP limitations.

### `docs/ARCHITECTURE.md`

Explain: - Frontend, server/API, Supabase and OpenRouter architecture. -
Authentication and authorization. - Database relationships. - Request
lifecycle. - Location search. - File storage and privacy. - AI
request/response flow.

### `docs/USER_GUIDE.md`

Explain customer and provider workflows with screenshots.

### `docs/DEPLOYMENT.md`

Include exact production setup, environment variables, migration,
storage, RLS, domain and smoke-test steps.

### `docs/TESTING.md`

List test cases, commands and results.

Final project submission must provide: - Live website URL. - GitHub
repository URL. - Short project description. - Technology stack and
architecture summary. - Screenshots of key working flows. - Evidence of
a working OpenRouter-powered assistant. - Test summary.

Do not claim deployment is complete until the live URL has been tested.

## 22. Definition of Done

The MVP is complete only when all of the following are true:

-   [ ] Responsive landing page and working navigation.
-   [ ] Registration, login, logout and password recovery work.
-   [ ] Customer and provider profiles persist in Supabase.
-   [ ] Provider can select categories, define service area and upload
    portfolio images.
-   [ ] Customer can search providers by category and area.
-   [ ] Search supports manual locality selection if geolocation is
    denied.
-   [ ] Customer can open a provider profile and inspect real reviews
    and portfolio.
-   [ ] Customer can submit a service request with description and
    photographs.
-   [ ] Provider can receive and manage assigned requests.
-   [ ] Job statuses persist and follow allowed transitions.
-   [ ] Customer can confirm completion and submit one eligible review.
-   [ ] Star ratings and review counts update correctly.
-   [ ] Saved providers and in-app notifications work.
-   [ ] Admin can moderate providers, reports and reviews.
-   [ ] RLS and server authorization protect private data.
-   [ ] OpenRouter chatbot returns real, context-appropriate responses.
-   [ ] AI API key is server-only and rate limits are active.
-   [ ] Automated tests cover core journeys and access control.
-   [ ] Production database, storage and app are deployed.
-   [ ] Live public URL, GitHub repository and documentation are ready.

## 23. Instructions to Antigravity IDE

Treat this document as the single source of truth for the Madadgar MVP.

1.  First inspect the current workspace and report the detected
    framework, existing files, and reusable components.
2.  If the workspace is empty, initialize the recommended stack. If a
    working stack already exists, adapt the architecture without
    unnecessary rewrites.
3.  Create a concise implementation plan and then execute it phase by
    phase.
4.  Implement real database-backed functionality. Do not substitute
    local arrays, browser storage or mock API responses for production
    features.
5.  Build complete user journeys, not isolated screens.
6.  Keep secrets in environment variables and server-only modules.
7.  Implement migrations, RLS and storage policies as code and test
    them.
8.  After each phase, run lint, type checks, tests and build checks; fix
    errors before continuing.
9.  Do not use fake provider records or fake ratings in production.
10. Do not leave non-functional buttons, dead links, TODO-only core
    flows or simulated AI responses.
11. If a third-party credential or account is required, implement the
    integration fully, add its variable to `.env.example`, and clearly
    list the exact manual setup step. Never invent credentials.
12. Do not claim a feature works until it has been run and verified.
13. Before final delivery, provide a concise report of completed phases,
    commands run, test results, outstanding manual configuration, live
    URL and GitHub repository URL.

**Priority order:** secure foundation → real database/auth → provider
discovery → service request workflow → ratings/trust → OpenRouter
assistant → testing → deployment.

Build Madadgar as a reliable, usable local-services marketplace MVP,
with particular attention to trust, privacy, area-based discovery and
genuine end-to-end functionality.
