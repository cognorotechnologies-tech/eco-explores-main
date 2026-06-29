# Implementation Plan: Production Readiness Upgrade

## Overview

This plan upgrades the EcoExplores platform from a Next.js 14 development prototype to a production-grade deployment. Tasks are ordered by dependency: framework upgrade first, then auth infrastructure, then features that depend on auth (RBAC, real-time, content management), then standalone features (SEO, exit popup, integrations), and finally deployment configuration.

## Tasks

- [x] 1. Framework Upgrade to Next.js 15 and React 19
  - [x] 1.1 Upgrade Next.js, React, and related dependencies to latest stable versions
    - Update `package.json`: `next` to ^15.0.0, `react` and `react-dom` to ^19.0.0
    - Update dev dependencies: `@types/react`, `@types/react-dom`, `eslint-config-next` to matching versions
    - Run `npm install` and resolve any peer dependency conflicts
    - _Requirements: 1.1, 1.2, 1.6_

  - [x] 1.2 Migrate async Server Component APIs and fix breaking changes
    - Audit all Server Components for `cookies()`, `headers()`, `params`, `searchParams` usage
    - Add `await` to all request-scoped API calls as required by Next.js 15
    - Update `next.config.mjs` for any deprecated config options
    - Fix any third-party dependency incompatibilities with React 19
    - Verify all existing page routes render without runtime errors
    - Run `next build` and `tsc --noEmit` to confirm zero errors
    - _Requirements: 1.3, 1.4, 1.5, 1.6_

- [x] 2. Checkpoint - Framework upgrade verification
  - Ensure `next build` and `tsc --noEmit` pass without errors, ask the user if questions arise.

- [x] 3. Supabase Client Layer Refactor
  - [x] 3.1 Create structured Supabase client module (`lib/supabase/`)
    - Create `lib/supabase/browser.ts` with `createClient()` using `createBrowserClient` from `@supabase/ssr`
    - Create `lib/supabase/server.ts` with async `createClient()` using `createServerClient` and `await cookies()`
    - Create `lib/supabase/middleware.ts` with `createMiddlewareClient()` for middleware auth
    - Create `lib/supabase/admin.ts` with `createAdminClient()` using service role key
    - Create `lib/supabase/mappers.ts` with row mapping utilities (snake_case → camelCase)
    - _Requirements: 2.6, 13.4_

  - [x] 3.2 Refactor `lib/data.ts` to query Supabase directly
    - Remove all imports from `seed-data.ts`
    - Convert all data functions to async, querying Supabase via server client
    - Implement error handling: render error page when Supabase is unreachable
    - Remove `seed-data.ts` from production code paths
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [x] 3.3 Add TypeScript types for new data models
    - Add `AdminRole`, `AdminUser`, `ActivityLog` types to `lib/types.ts`
    - Add `WebhookPayload`, `WebhookTarget`, `ImportResult`, `ColumnMapping` interfaces
    - Add `TourJsonLd` and `BlogPost` type definitions
    - _Requirements: 3.1, 3.2_

- [x] 4. Authentication System
  - [x] 4.1 Implement auth middleware (`middleware.ts`)
    - Create root `middleware.ts` with admin route protection
    - Verify session cookie via `supabase.auth.getUser()`
    - Redirect unauthenticated users to `/admin/login?next={path}`
    - Redirect authenticated users away from login page to `/admin`
    - Configure matcher for `/admin/:path*`
    - _Requirements: 2.5, 2.9, 2.10_

  - [x] 4.2 Create login page (`app/admin/login/page.tsx`)
    - Build login form with email and password fields and submit button
    - Call `supabase.auth.signInWithPassword()` on submit
    - Display generic error message on invalid credentials (no field-specific hints)
    - Redirect to `next` param URL or `/admin` on success
    - Implement 5-attempt lockout display (Supabase handles rate limiting)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.8_

  - [x] 4.3 Implement logout functionality
    - Add logout button to admin layout
    - Call `supabase.auth.signOut()` and redirect to login page
    - Configure session expiry to 7 days of inactivity via Supabase project settings
    - _Requirements: 2.6, 2.7_

  - [ ]* 4.4 Write unit tests for auth middleware logic
    - Test unauthenticated redirect with `next` param preservation
    - Test authenticated user bypass
    - Test login page redirect for authenticated users
    - _Requirements: 2.5, 2.9, 2.10_

- [x] 5. Role-Based Access Control
  - [x] 5.1 Implement role guard utility (`lib/auth/role-guard.ts`)
    - Define `RESTRICTED_ROUTES` array
    - Implement `canAccess(role, pathname)` function
    - Implement `getCurrentAdminUser()` helper that queries `admin_users` by `auth.uid()`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 5.2 Apply role-based navigation and route protection in admin layout
    - Update `app/admin/layout.tsx` to fetch current user role
    - Conditionally hide restricted nav items for Employee role
    - Add server-side role check on restricted pages (`/admin/team`, `/admin/settings`, `/admin/settings/whatsapp`)
    - Display access-denied message and redirect for unauthorized Employee access
    - _Requirements: 3.3, 3.4, 3.5_

  - [x] 5.3 Create RLS policies for role-based database access
    - Drop overly permissive `admin_users` policy
    - Create "Owners can manage all admin users" policy
    - Create "Users can read own admin record" policy
    - Ensure Employee cannot INSERT/UPDATE/DELETE on `admin_users`
    - _Requirements: 3.6, 3.7_

  - [ ]* 5.4 Write property test for role access control
    - **Property 1: Role access completeness — Owner can access all routes, Employee is denied all restricted routes**
    - **Validates: Requirements 3.3, 3.4, 3.5**

- [x] 6. Checkpoint - Auth and RBAC verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Real-Time Quote Notifications
  - [x] 7.1 Implement Realtime subscription on admin dashboard
    - Subscribe to `quote_requests` INSERT and UPDATE events using Supabase Realtime
    - Display toast notification on new quote (customer name + destination, auto-dismiss 8s)
    - Prepend new quotes to the quotes list without page refresh
    - Update quote status changes in real-time on the quotes page
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 7.2 Implement connection resilience and error handling
    - Display "Reconnecting..." indicator on connection drop
    - Implement exponential backoff reconnection (1s start, max 5 attempts)
    - Show persistent error indicator after 5 failed reconnection attempts with manual refresh action
    - _Requirements: 4.5, 4.6_

- [x] 8. ISR Revalidation Wiring
  - [x] 8.1 Enhance revalidation endpoint (`app/api/admin/revalidate/route.ts`)
    - Add authenticated admin session verification
    - Validate paths array (max 10 items, each non-empty string starting with `/`)
    - Call `revalidatePath()` for each valid path
    - Return `{ revalidated: string[], errors: string[] }` response
    - Reject unauthenticated requests with error response
    - _Requirements: 5.4, 5.7_

  - [x] 8.2 Wire revalidation calls into admin save operations
    - Trigger revalidation on package save (paths: `/`, `/tours/[slug]`, `/destinations/[destination]`)
    - Trigger revalidation on settings save (paths: `/`, affected pages)
    - Trigger revalidation on blog publish/update (paths: `/`, `/blog`, `/blog/[slug]`)
    - Display confirmation message listing refreshed paths on success
    - Display error message on revalidation failure ("content saved but pages may be stale")
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6_

- [x] 9. Webhook Dispatcher for Quote Notifications
  - [x] 9.1 Implement webhook dispatcher module (`lib/webhooks/dispatcher.ts`)
    - Create `dispatchWebhooks()` function that sends to configured targets
    - Create `deliverWithRetry()` with 10s timeout, single retry after 30s
    - Log failures to `activity_logs` table (timestamp, target URL, HTTP status)
    - Log permanent failures with `status: 'failed_permanent'`
    - _Requirements: 9.1, 9.3, 9.4_

  - [x] 9.2 Integrate webhook dispatch into quote submission API
    - Invoke dispatcher via Next.js 15 `after()` API for non-blocking execution
    - Send n8n webhook with quote details and authorization header
    - Send WATI WhatsApp template message when configured
    - Send Brevo transactional email when configured
    - Ensure quote response returns within 200ms independent of webhook delivery
    - _Requirements: 9.1, 9.2, 9.5, 9.6, 9.7, 9.8_

- [x] 10. Checkpoint - Real-time and webhooks verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Team Management
  - [x] 11.1 Implement team management page (`app/admin/team/page.tsx`)
    - Display team members list with name, email, role, and active status
    - Show "Add Employee" button for Owner role
    - Build Add Employee form (name, email, temporary password)
    - Validate: name 1-100 chars, valid email, password min 8 chars
    - _Requirements: 8.1, 8.2, 8.5_

  - [x] 11.2 Implement team management API routes
    - Create API route for adding employee: create Supabase Auth user + insert `admin_users` row atomically
    - Roll back Auth user if `admin_users` insert fails
    - Handle duplicate email error
    - Implement deactivate: set `is_active` false, disable Auth user, invalidate sessions
    - Implement reactivate: set `is_active` true, re-enable Auth user
    - Prevent self-deactivation for Owner
    - _Requirements: 8.2, 8.3, 8.4, 8.6, 8.7, 8.8, 8.9_

- [x] 12. Blog Content Management
  - [x] 12.1 Create blog management page (`app/admin/blog/page.tsx`)
    - List all blog posts with title, status, category, published date
    - Sort by `publishedAt` descending with drafts first
    - Add "New Post" button
    - _Requirements: 11.1_

  - [x] 12.2 Implement blog editor component (`components/admin/BlogEditor.tsx`)
    - Build form with fields: title (max 120), slug (auto-generated, editable, max 200), category dropdown, excerpt (max 300), body (markdown textarea), cover image picker, read time
    - Auto-generate slug from title (lowercase, trim, replace non-alphanumeric with hyphen, strip leading/trailing hyphens)
    - Pre-populate fields when editing existing post
    - Show slug-change warning for published posts
    - Validate required title field
    - _Requirements: 11.2, 11.4, 11.5, 11.6, 11.7_

  - [x] 12.3 Implement blog CRUD API routes
    - Create/update blog post endpoint
    - Trigger revalidation on publish (`/blog`, `/blog/[slug]`)
    - Save as draft without revalidation when no `publishedAt`
    - _Requirements: 11.3, 11.8_

  - [ ]* 12.4 Write property test for slug generation
    - **Property 2: Slug generation produces valid URL-safe strings — output contains only lowercase alphanumeric and hyphens, no leading/trailing hyphens**
    - **Validates: Requirements 11.4**

- [x] 13. Contact Import
  - [x] 13.1 Implement contact importer component (`components/admin/ContactImporter.tsx`)
    - Add "Import Contacts" button to contacts page
    - Handle CSV file upload (max 10 MB, max 5,000 rows)
    - Parse CSV and display column-mapping interface
    - Map detected columns to contact fields (name, phone, email, city, state, source, tags)
    - _Requirements: 12.1, 12.2, 12.6, 12.9_

  - [x] 13.2 Implement contact import processing logic
    - Insert contacts into `contacts` table on mapping confirmation
    - Skip rows with duplicate phone numbers (existing in DB or earlier in same file)
    - Skip rows missing required `name` or `phone` fields
    - Display import summary (total, imported, skipped duplicates, failed)
    - _Requirements: 12.3, 12.4, 12.5_

  - [x] 13.3 Implement Google Sheets import option
    - Accept Google Sheets URL input
    - Fetch sheet data via Google Sheets API with configured service account
    - Proceed with same column-mapping flow as CSV
    - Handle API errors gracefully
    - _Requirements: 12.7, 12.8_

  - [ ]* 13.4 Write property test for CSV deduplication
    - **Property 3: CSV deduplication invariant — imported count + skipped duplicates + failed rows always equals total rows processed**
    - **Validates: Requirements 12.3, 12.4, 12.5**

- [x] 14. Checkpoint - Content management verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 15. Exit Intent Popup
  - [x] 15.1 Implement exit intent popup component (`components/ExitIntentPopup.tsx`)
    - Create client component with mouseleave event listener on document
    - Enforce 10-second delay gate after page load
    - Display modal with tour name, prompt, and WhatsApp CTA button
    - Build WhatsApp link: `https://wa.me/{contact_whatsapp}?text={message}` with tour name
    - Add close button (top-right) and backdrop click dismiss
    - Store dismissal flag in sessionStorage (no repeat for session)
    - Hide on viewports below 768px width
    - Do not render if `contact_whatsapp` setting is not configured
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7_

  - [x] 15.2 Add accessibility features to exit intent popup
    - Implement focus trap within modal while open
    - Add `role="dialog"` and `aria-modal="true"` attributes
    - Add accessible label via `aria-labelledby`
    - Return focus to previously focused element on dismissal
    - _Requirements: 6.6_

  - [x] 15.3 Integrate exit intent popup into tour detail pages
    - Add `ExitIntentPopup` to `/tours/[slug]` page layout
    - Pass tour name and whatsapp number from site settings
    - _Requirements: 6.1, 6.2_

- [x] 16. SEO Structured Data
  - [x] 16.1 Implement JSON-LD generator (`lib/seo/tour-jsonld.ts`)
    - Create `generateTourJsonLd()` function producing `TouristTrip` schema
    - Include: name, description (max 300 chars), touristType, offers (price in INR), provider ("EcoExplores")
    - Conditionally include: itinerary (as ItemList), image (only if valid URL), temporalCoverage (if bestSeason non-empty)
    - Omit itinerary if array is empty, omit image if null
    - Create `generateBreadcrumbJsonLd()` for navigation path
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.6, 7.7_

  - [x] 16.2 Embed JSON-LD in tour detail pages
    - Render `<script type="application/ld+json">` in tour page `<head>`
    - Include both TouristTrip and BreadcrumbList JSON-LD
    - Breadcrumb path: Home > Destinations > [Destination] > [Tour Name]
    - _Requirements: 7.1, 7.5, 7.6_

  - [ ]* 16.3 Write property test for JSON-LD generation
    - **Property 4: JSON-LD structural invariants — output always has @context, @type, name, offers, provider; image is never null/empty; itinerary is never an empty array**
    - **Validates: Requirements 7.2, 7.4, 7.7**

- [x] 17. Cal.com Booking Widget Integration
  - [x] 17.1 Implement consultation page with Cal.com widget (`app/consultation/page.tsx`)
    - Install `@calcom/embed-react` package
    - Embed Cal widget inline using `CALCOM_EMBED_URL` environment variable
    - Apply platform color scheme (forest green primary, gold accents) via embed config
    - Fall back to existing lead capture form if `CALCOM_EMBED_URL` is not set or empty
    - Fall back to lead capture form with unavailability message if widget fails to load within 10s
    - _Requirements: 10.1, 10.2, 10.4, 10.5, 10.6_

  - [x] 17.2 Implement consultation booking storage
    - Create API route or webhook handler to store booking data
    - Insert record into `consultation_bookings` table (name, phone, email, calcom_booking_id, scheduled_time)
    - _Requirements: 10.3_

- [x] 18. Production Environment and Deployment Configuration
  - [x] 18.1 Update `.env.example` with all required environment variables
    - List all variables with descriptive comments: NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, CALCOM_EMBED_URL, N8N_WEBHOOK_URL, WATI_API_ENDPOINT, WATI_API_TOKEN, BREVO_API_KEY, MAUTIC_BASE_URL, NEXT_PUBLIC_PLAUSIBLE_DOMAIN
    - _Requirements: 14.1_

  - [x] 18.2 Configure `next.config.mjs` for production
    - Add image remote patterns for Supabase storage
    - Add security headers: Content-Security-Policy, X-Frame-Options (DENY), Strict-Transport-Security (max-age ≥ 31536000)
    - Set standalone output configuration
    - Configure ISR default revalidation period of 60 seconds for public routes
    - _Requirements: 14.2, 14.3_

  - [x] 18.3 Implement build-time environment variable validation
    - Create validation script that checks all required env vars at build time
    - Exit with non-zero status and list missing variables if any are absent
    - Specifically fail if `NEXT_PUBLIC_SITE_URL` is not set
    - _Requirements: 14.5, 14.6_

  - [x] 18.4 Configure Supabase storage CORS
    - Allow requests from `NEXT_PUBLIC_SITE_URL` domain and `localhost:3000`
    - _Requirements: 14.4_

- [x] 19. Final Checkpoint - Full build and integration verification
  - Ensure `next build` and `tsc --noEmit` pass, all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation between major feature groups
- Property tests validate universal correctness properties from the design
- Unit tests validate specific examples and edge cases
- The dependency order ensures: framework → auth → RBAC → features depending on auth → standalone features → deployment config

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["3.1", "3.3"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["4.1", "4.2"] },
    { "id": 5, "tasks": ["4.3", "4.4", "5.1"] },
    { "id": 6, "tasks": ["5.2", "5.3"] },
    { "id": 7, "tasks": ["5.4", "7.1", "8.1"] },
    { "id": 8, "tasks": ["7.2", "8.2", "9.1"] },
    { "id": 9, "tasks": ["9.2", "11.1"] },
    { "id": 10, "tasks": ["11.2", "12.1", "15.1"] },
    { "id": 11, "tasks": ["12.2", "12.3", "13.1", "15.2", "16.1"] },
    { "id": 12, "tasks": ["12.4", "13.2", "15.3", "16.2", "17.1"] },
    { "id": 13, "tasks": ["13.3", "13.4", "16.3", "17.2"] },
    { "id": 14, "tasks": ["18.1", "18.2", "18.3", "18.4"] }
  ]
}
```
