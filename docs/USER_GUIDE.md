# Madadgar — User & Administrator Guide

## 1. Customer Workflow
1. **Discover Local Workers (`/` or `/search`):**
   - Select a service category (e.g., *Electrician* or *AC & HVAC Mechanic*).
   - Enter your **City** and **Area / Locality** (e.g., *F-10, Islamabad*), or click **Use my location (optional)** for PostGIS distance calculation.
   - Review cards showing **Serves this area** or calculated km distance, availability, completed job counts, and verified ratings.
2. **Inspect Trust Profile (`/providers/[id]`):**
   - Review the **Madadgar Worker Trust Profile** panel, honest verification badge explanations, declared service localities, and work portfolio photographs.
3. **Submit a Service Request:**
   - Sign in or create an account (`/register`).
   - Fill out the **Request Service** form on the provider's profile, including problem details, preferred date/window, and up to 5 photos.
4. **Track Progress & Confirm Completion (`/dashboard/requests/[id]`):**
   - Follow real-time status history and header notifications as the provider accepts, starts work, and marks work finished.
   - Click **Confirm Job Completed** once satisfied, then submit your verified 1–5 star review.

## 2. Service Provider (Worker) Workflow
1. **Register & Onboard (`/register?role=provider` → `/provider/onboarding`):**
   - Verify your email address and complete your professional headline, bio, skills, experience, working hours, and categories.
   - Set your **Primary City & Locality**, coverage radius (`km`), optional nearby public landmark (never enter your private home address), optional approximate map pin, and any **Additional Service Localities**.
2. **Upload Work Portfolio (`/provider/portfolio`):**
   - Upload up to 12 genuine JPEG/PNG/WebP photographs of completed installations or repairs.
3. **Manage Incoming Jobs (`/provider/requests`):**
   - Accept or decline pending requests in your area.
   - Move accepted jobs to **In Progress**, then click **Mark Work Finished** so the customer can confirm completion and leave a verified rating.

## 3. Administrator Workflow (`/admin`)
- Assign an admin in Supabase SQL Editor (`UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@email.com';`).
- Review pending provider profiles and portfolios in `/admin/providers` (Approve, Reject, Suspend, or Reactivate with notes).
- Manage service categories in `/admin/categories`, resolve disputed requests in `/admin/requests`, moderate flagged reviews/reports in `/admin/reviews-reports`, and inspect every recorded action in `/admin/audit-log`.
