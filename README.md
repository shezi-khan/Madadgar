# Madadgar — Location-Based Home & Technical Services Marketplace

Madadgar is a full-stack Next.js marketplace connecting households across Pakistan with independent local technicians (electricians, plumbers, AC/HVAC mechanics, solar technicians, appliance specialists, carpenters, painters, masons, and handymen) backed by **genuine area-based discovery** and **transparent worker trust profiles**.

---

## Core Capabilities

### 1. Area-Based Provider Discovery (Priority 1)
- **Manual City & Locality Search:** Works without requiring browser GPS permission. Supports Pakistan cities and localities (Islamabad sectors, Rawalpindi, Lahore, Karachi, Peshawar, Faisalabad, Multan, and custom localities).
- **PostGIS Geospatial Matching:** When approximate service coordinates and optional customer location exist, `public.search_providers` calculates true distances via PostGIS `ST_DWithin` and `ST_Distance` bounded by both the worker's declared `service_radius_km` and the customer's search radius.
- **Transparent Match Labels:** Distance in km is shown **only** when calculated from valid coordinates; normalized text matches are explicitly labeled **`Serves this area`**.
- **Normalized Multi-Locality Coverage:** Workers declare a primary area plus multiple additional sectors/neighbourhoods in `provider_service_areas`.

### 2. Transparent Worker Trust & Verified Rating System (Priority 2)
- **Completed-Job Evidence:** Displays confirmed completed Madadgar job counts, account age, profile completeness percentage, and portfolio photographs.
- **One Review Per Completed Job:** Enforced in both Next.js server handlers and PostgreSQL triggers/unique constraints. Providers cannot review themselves or alter customer feedback.
- **Honest Status Labels:** Clearly distinguishes **`Email verified`** and **`Madadgar profile approved`** (admin listing review) without making false claims of government licensing or police background checks.

### 3. End-to-End Request Lifecycle & Private Uploads
- Customers submit requests with up to 5 private job photographs (`request-images` bucket).
- Validated status transitions (`pending` → `accepted` / `rejected` / `cancelled`, `accepted` → `in_progress` / `cancelled` / `disputed`, dual-step completion where provider marks work done and customer confirms `completed`, 7-day post-completion dispute window, and admin dispute resolution).
- Chronological `request_status_history` timeline and automatic in-app `notifications`.

### 4. Admin Moderation Console & Audit Trail
- Protected `/admin` workspace (`role = 'admin'` verified server-side and via RLS).
- Provider approval/rejection/suspension queue, category management, abuse report & review moderation, and immutable `admin_audit_log`.

### 5. Madadgar AI Assistant (OpenRouter)
- Server-only `POST /api/ai/chat` supporting English, Urdu (اردو), and Roman Urdu.
- Enforces rate limits, timeouts, Zod input validation, hazardous-work DIY warnings, and strict anti-hallucination boundaries.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Full-stack framework | Next.js 16 (App Router, Server Components, Route Handlers, `proxy.ts`) |
| Language | TypeScript (strict mode) |
| Styling & Icons | Tailwind CSS v4 + Lucide Icons |
| Forms & Validation | React Hook Form + Zod |
| Database & Geospatial | Supabase PostgreSQL 17 + PostGIS (`geography(Point, 4326)` + GiST indexes) |
| Auth & Storage | Supabase Auth (`@supabase/ssr`) + Supabase Storage (`avatars`, `provider-portfolio`, `request-images`) |
| Maps | Leaflet + OpenStreetMap tiles (client dynamic import) |
| AI Assistant | OpenRouter Chat Completions API (server-only) |
| Observability | `@vercel/functions` Custom Metrics (`metric()`) |
| Testing | Vitest + Testing Library (unit) & Playwright (E2E) |
| Hosting | Vercel |

---

## Local Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` (which is git-ignored) and populate your values:
   ```bash
   cp .env.example .env.local
   ```

   Required variables:
   - `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` locally, or your production HTTPS domain on Vercel
   - `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`) — Supabase public client key
   - `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) — Server-only privileged key (never expose with `NEXT_PUBLIC_`)
   - `OPENROUTER_API_KEY` — Server-only OpenRouter API key
   - `OPENROUTER_MODEL` — Supported OpenRouter model ID (e.g. `openai/gpt-4o-mini` or `google/gemini-2.5-flash`)

3. **Apply Supabase database migrations:**
   Run the SQL migrations in `supabase/migrations/` in order (`000001`, `000002`, `000003`) against your Supabase PostgreSQL project via Supabase CLI (`supabase db push`) or Supabase SQL/MCP tooling.

4. **Start the development server:**
   ```bash
   npm run dev
   ```

---

## Quality & Testing Commands

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint check
npm test            # Vitest unit test suite
npm run build       # Production Next.js build
npm run test:e2e    # Playwright E2E suite
```

---

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [User & Admin Guide](docs/USER_GUIDE.md)
- [Deployment Runbook](docs/DEPLOYMENT.md)
- [Testing Guide](docs/TESTING.md)

---

## Known MVP Limitations
- Notifications are delivered in-app (`notifications` table + header notification bell); external transactional SMS/WhatsApp alerts are deferred beyond MVP.
- Payments between customers and independent technicians are settled directly off-platform after on-site inspection; indicative prices on profiles are informational only.
- Admin role assignment is intentionally restricted to trusted server/database administration (`UPDATE public.profiles SET role = 'admin' WHERE email = '...'`) and can never be self-assigned during signup.
