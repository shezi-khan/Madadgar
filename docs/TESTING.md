# Madadgar — Testing Guide & Verification Matrix

## 1. Automated Commands

| Check | Command | Purpose |
| --- | --- | --- |
| TypeScript strict check | `npm run typecheck` | Verifies strict types across pages, API routes, and components |
| Linting | `npm run lint` | Runs Next.js Core Web Vitals & TypeScript ESLint rules |
| Unit tests | `npm test` | Runs Vitest suite for status workflow, review eligibility, trust labels, Zod validation, rate limits, file uploads, and OpenRouter config |
| Production build | `npm run build` | Compiles production Next.js App Router bundle |
| End-to-end tests | `npm run test:e2e` | Runs Playwright desktop & mobile Chromium browser journeys |

## 2. Unit Test Coverage (`tests/unit/`)
- **`status-transitions.test.ts`**:
  - Provider accept/reject on `pending` requests.
  - Customer cancellation allowed on `pending`, blocked once `accepted`.
  - Dual-step completion (`mark_work_done` by provider → `confirm_completion` by customer).
  - 7-day post-completion dispute window and admin-only dispute resolution.
- **`trust-and-validation.test.ts`**:
  - Review eligibility (blocks non-completed requests, duplicate reviews, cross-customer reviews, and provider self-reviews).
  - Honest verification badge generation (ensures no certification/license/background-check claims).
  - Transparent profile completeness scoring and area text normalization.
  - Zod allowlists for search sort modes and star rating bounds.
- **`openrouter-and-security.test.ts`**:
  - Anti-hallucination and multilingual (English / Urdu / Roman Urdu) system prompt verification.
  - Missing `OPENROUTER_API_KEY` throws `OpenRouterConfigError` rather than returning simulated AI responses.
  - Sliding-window rate limiter enforcement and 5 MB JPEG/PNG/WebP upload validation.

## 3. E2E & Database Security Coverage
- **`tests/e2e/madadgar.spec.ts`**:
  - Landing page hero area search, category discovery, and manual locality search without GPS permission.
  - Server-side redirect protection on `/dashboard`, `/provider/dashboard`, and `/admin`.
  - Unauthorized request detail API denial (`401`/`403`) and zero secret leakage on `/api/health`.
  - Public signup validation without admin role self-selection, plus floating `Madadgar Assistant` UI accessibility on desktop and mobile viewports.
- **`supabase/tests/rls_access_control.sql`**:
  - Asserts `rowsecurity = true` across all 16 application tables in `public`.
