# Design Document: Production Readiness Upgrade

## Overview

This design covers the full production-readiness upgrade of the EcoExplores travel agency platform. The upgrade transforms the application from a development prototype (Next.js 14, no auth, static seed-data fallbacks) into a production-grade deployment with authentication, real-time features, SEO structured data, notification integrations, and content management tooling.

The upgrade spans 14 requirements organized into these logical groups:

1. **Framework modernization** — Next.js 15 + React 19 (Req 1)
2. **Auth & access control** — Supabase Auth with RBAC (Req 2, 3)
3. **Real-time & caching** — Realtime subscriptions + ISR wiring (Req 4, 5)
4. **Lead capture & notifications** — Exit popup, webhooks, Cal.com (Req 6, 9, 10)
5. **SEO** — JSON-LD structured data (Req 7)
6. **Content management** — Blog editor, contact import, team management (Req 8, 11, 12)
7. **Data layer & deployment** — Remove seed fallback, production config (Req 13, 14)

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Use `@supabase/ssr` with Next.js middleware for auth | Already in package.json; cookie-based sessions work with SSR and ISR |
| Webhook dispatch via Edge Runtime background task | Non-blocking; quote response returns immediately per Req 9.5 |
| JSON-LD generated as server component output | No client JS overhead; validated at build time |
| Blog body stored as Markdown (not rich text) | Simpler storage, renders server-side, no WYSIWYG dependency |
| CSV parsing with `papaparse` | Well-maintained, handles edge cases, small bundle |
| Cal.com via `@calcom/embed-react` | Official embed SDK, supports theming |

---

## Architecture

```mermaid
graph TB
    subgraph "Client (Browser)"
        PUB[Public Pages - SSR/ISR]
        ADMIN[Admin SPA - Client Components]
        RT[Realtime Subscription]
    end

    subgraph "Next.js 15 Server"
        MW[Middleware - Auth Check]
        SC[Server Components]
        API[API Routes]
        WH[Webhook Dispatcher]
        REVAL[Revalidation Endpoint]
    end

    subgraph "Supabase"
        AUTH[Auth Service]
        DB[(PostgreSQL + RLS)]
        STORAGE[Storage - Media]
        REALTIME[Realtime Engine]
    end

    subgraph "External Services"
        N8N[n8n Webhook]
        WATI[WATI WhatsApp API]
        BREVO[Brevo Email API]
        CAL[Cal.com]
    end

    PUB --> SC
    ADMIN --> API
    ADMIN --> RT
    RT --> REALTIME
    MW --> AUTH
    SC --> DB
    API --> DB
    API --> WH
    WH --> N8N
    WH --> WATI
    WH --> BREVO
    REVAL --> SC
    REALTIME --> DB
    CAL -.-> API
```

### Request Flow — Admin Portal

```mermaid
sequenceDiagram
    participant B as Browser
    participant M as Middleware
    participant A as Supabase Auth
    participant R as API Route
    participant D as Database

    B->>M: GET /admin/quotes
    M->>A: Verify session cookie
    alt Valid session
        A-->>M: User + role
        M-->>B: Allow (pass through)
        B->>R: fetch /api/quotes
        R->>D: SELECT with RLS
        D-->>R: Data
        R-->>B: JSON response
    else Invalid/expired
        A-->>M: 401
        M-->>B: Redirect /admin/login?next=/admin/quotes
    end
```

---

## Components and Interfaces

### 1. Supabase Client Layer (Refactored `lib/supabase/`)

The current single-file `lib/supabase.ts` is replaced with a structured module:

```
lib/supabase/
├── browser.ts      # createBrowserClient() for client components
├── server.ts       # createServerClient() for server components/route handlers
├── middleware.ts   # createMiddlewareClient() for middleware
└── admin.ts        # createAdminClient() for service-role operations (webhooks, team mgmt)
```

**Interfaces:**

```typescript
// lib/supabase/browser.ts
import { createBrowserClient } from '@supabase/ssr';
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
export async function createClient() {
  const cookieStore = await cookies(); // Next.js 15: async
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: (cookiesToSet) => { /* set each */ } } }
  );
}

// lib/supabase/admin.ts
import { createClient } from '@supabase/supabase-js';
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
```

### 2. Auth Middleware (`middleware.ts`)

```typescript
// middleware.ts (project root)
import { createMiddlewareClient } from '@/lib/supabase/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);
  const { data: { user } } = await supabase.auth.getUser();

  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin');
  const isLoginPage = request.nextUrl.pathname === '/admin/login';

  if (isAdminRoute && !isLoginPage && !user) {
    const loginUrl = new URL('/admin/login', request.url);
    loginUrl.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginPage && user) {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  return response;
}

export const config = { matcher: ['/admin/:path*'] };
```

### 3. Role Guard (`lib/auth/role-guard.ts`)

```typescript
export type AdminRole = 'owner' | 'employee';

export interface AdminUser {
  id: string;
  authUserId: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
}

export const RESTRICTED_ROUTES: string[] = ['/admin/team', '/admin/settings', '/admin/settings/whatsapp'];

export function canAccess(role: AdminRole, pathname: string): boolean {
  if (role === 'owner') return true;
  return !RESTRICTED_ROUTES.some(r => pathname.startsWith(r));
}
```

### 4. Webhook Dispatcher (`lib/webhooks/dispatcher.ts`)

```typescript
export interface WebhookPayload {
  quoteId: string;
  fullName: string;
  phone: string;
  destination: string;
  travelMonth: string;
  groupSize: number;
}

export interface WebhookTarget {
  type: 'n8n' | 'wati' | 'brevo';
  url: string;
  authHeader?: string;
}

export async function dispatchWebhooks(payload: WebhookPayload, targets: WebhookTarget[]): Promise<void>;
export async function deliverWithRetry(target: WebhookTarget, payload: WebhookPayload): Promise<void>;
```

The dispatcher is invoked via `waitUntil()` (Next.js 15 `after()` API) so the quote submission response returns immediately.

### 5. Exit Intent Popup (`components/ExitIntentPopup.tsx`)

```typescript
export interface ExitIntentPopupProps {
  tourName: string;
  whatsappNumber: string; // from site_settings.contact_whatsapp
}

// Client component with:
// - mouseleave event listener on document (desktop only)
// - 10-second delay gate
// - sessionStorage dismissal flag
// - Focus trap (aria-modal, role="dialog")
// - 768px min-width media query check
```

### 6. JSON-LD Generator (`lib/seo/tour-jsonld.ts`)

```typescript
export interface TourJsonLd {
  '@context': 'https://schema.org';
  '@type': 'TouristTrip';
  name: string;
  description: string;
  touristType: string;
  itinerary?: object;
  offers: object;
  provider: object;
  image?: string;
  temporalCoverage?: string;
}

export function generateTourJsonLd(pkg: TourPackage, imageUrl: string | null): TourJsonLd;
export function generateBreadcrumbJsonLd(pkg: TourPackage): object;
```

### 7. Blog Editor (`components/admin/BlogEditor.tsx`)

```typescript
export interface BlogEditorProps {
  post?: BlogPost; // undefined = new post
  onSave: (post: BlogPost) => Promise<void>;
}

// Features:
// - Title → slug auto-generation
// - Markdown body textarea (or future MDX editor)
// - MediaLibraryPicker for cover image
// - Category dropdown (himachal | uttarakhand | ladakh | general)
// - Publish toggle (sets publishedAt)
// - Slug-change warning for published posts
```

### 8. Contact Importer (`components/admin/ContactImporter.tsx`)

```typescript
export interface ImportResult {
  totalRows: number;
  imported: number;
  skippedDuplicates: number;
  failedRows: number;
}

export interface ColumnMapping {
  [csvColumn: string]: 'name' | 'phone' | 'email' | 'city' | 'state' | 'source' | 'tags' | null;
}

// Flow: Upload CSV → Parse → Show mapping UI → Confirm → Batch insert → Show summary
```

### 9. Revalidation Endpoint (Enhanced `app/api/admin/revalidate/route.ts`)

```typescript
// Enhanced with auth check and path validation
export async function POST(request: Request): Promise<Response>;
// - Verifies authenticated admin session
// - Validates paths array (max 10, each starts with '/')
// - Calls revalidatePath() for each valid path
// - Returns { revalidated: string[], errors: string[] }
```

### 10. Data Layer (`lib/data.ts` — Refactored)

The current `lib/data.ts` imports from `seed-data.ts`. It will be refactored to query Supabase directly:

```typescript
// lib/data.ts (refactored)
import { createClient } from '@/lib/supabase/server';

export async function activePackages(): Promise<TourPackage[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('tour_packages').select('*').eq('is_active', true).order('sort_order');
  return (data ?? []).map(mapPackageRow);
}

// All functions become async, returning data from Supabase
// No seed-data imports remain
```

---

## Data Models

### Existing Tables (from migration)

The database schema is already defined in `supabase/migrations/202605110001_init_mvp.sql`. Key tables:

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `admin_users` | Team members with roles | `auth_user_id`, `role`, `is_active` |
| `tour_packages` | Tour listings | `slug`, `destination`, `itinerary_json`, `hero_image_id` |
| `quote_requests` | Customer inquiries | `full_name`, `phone`, `destination`, `status` |
| `site_settings` | Key-value config | `key`, `value`, `section` |
| `media_library` | Image assets | `url`, `storage_path`, `section_tag` |
| `blog_posts` | Blog content | `slug`, `title`, `body`, `published_at` |
| `contacts` | Lead database | `name`, `phone` (unique), `tags` |
| `consultation_bookings` | Cal.com bookings | `calcom_booking_id`, `preferred_time` |
| `activity_logs` | Audit trail | `entity_type`, `action`, `metadata` |

### New RLS Policies Required

The existing RLS policies are overly permissive for `authenticated` users. New policies needed:

```sql
-- Employee cannot modify admin_users (except read own record)
DROP POLICY "Authenticated users can manage admin data" ON public.admin_users;

CREATE POLICY "Owners can manage all admin users"
ON public.admin_users FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.admin_users au WHERE au.auth_user_id = auth.uid() AND au.role = 'owner')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_users au WHERE au.auth_user_id = auth.uid() AND au.role = 'owner')
);

CREATE POLICY "Users can read own admin record"
ON public.admin_users FOR SELECT TO authenticated
USING (auth_user_id = auth.uid());
```

### TypeScript Type Additions

```typescript
// lib/types.ts additions
export type AdminRole = 'owner' | 'employee';

export type AdminUser = {
  id: string;
  authUserId: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
};

export type ActivityLog = {
  id: string;
  actorId: string;
  entityType: string;
  entityId: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};
```

### Row Mapping (snake_case → camelCase)

A utility maps database rows to TypeScript types:

```typescript
// lib/supabase/mappers.ts
export function mapPackageRow(row: Record<string, unknown>): TourPackage {
  return {
    id: row.id as string,
    name: row.name as string,
    slug: row.slug as string,
    destination: row.destination as Destination,
    itinerary: row.itinerary_json as TourPackage['itinerary'],
    heroImageId: row.hero_image_id as string,
    // ... etc
  };
}
```

---

## Error Handling

### Authentication Errors

| Scenario | Behavior |
|----------|----------|
| Invalid credentials | Generic "Invalid email or password" message (no field-specific hints) |
| Account locked (5 failed attempts in 15 min) | "Account temporarily locked. Try again in 15 minutes." |
| Expired session | Redirect to `/admin/login?next={current_path}` |
| Deactivated account | Session invalidated; redirect to login with "Account deactivated" message |

### Data Layer Errors

| Scenario | Behavior |
|----------|----------|
| Supabase unreachable (server render) | Render error page with "Service temporarily unavailable" |
| Supabase unreachable (client fetch) | Show inline error banner with retry button |
| RLS policy rejection | Return 403 with "Insufficient permissions" |

### Webhook Errors

| Scenario | Behavior |
|----------|----------|
| Webhook timeout (>10s) | Log to `activity_logs`, retry once after 30s |
| Retry also fails | Log with `status: 'failed_permanent'`, no further retries |
| Webhook URL not configured | Skip silently (no error) |

### Import Errors

| Scenario | Behavior |
|----------|----------|
| File > 10 MB | Reject before parsing with size error |
| File > 5,000 rows | Reject before insert with row-limit error |
| Invalid CSV format | Show parse error, no rows inserted |
| Missing name/phone in row | Skip row, increment failed count |
| Duplicate phone | Skip row, increment skipped count |

### Revalidation Errors

| Scenario | Behavior |
|----------|----------|
| Endpoint unreachable | Show warning: "Content saved but public pages may be stale" |
| > 10 paths in request | Reject with validation error |
| Invalid path format | Skip invalid paths, process valid ones |

---

## Testing Strategy

### Unit Tests (Vitest)

- **Slug generation** — title-to-slug conversion edge cases
- **JSON-LD generation** — output structure for various package configurations
- **Role guard** — `canAccess()` for all route/role combinations
- **Row mappers** — snake_case to camelCase conversion
- **CSV parsing** — column detection, duplicate handling, validation
- **Webhook payload construction** — correct field mapping
- **Exit intent logic** — timer gate, dismissal flag, viewport check

### Integration Tests (Vitest + Supabase local)

- **Auth flow** — login, session creation, logout, redirect behavior
- **RLS policies** — owner vs employee access to restricted tables
- **Revalidation endpoint** — auth check, path validation, actual revalidation
- **Quote submission → webhook dispatch** — end-to-end with mocked external services
- **Blog CRUD** — create, update, publish, revalidation trigger
- **Contact import** — CSV upload, dedup, summary generation

### Property-Based Tests (fast-check)

Property-based testing applies to the pure logic functions in this upgrade:
- Slug generation (round-trip and invariant properties)
- JSON-LD generation (structural invariants)
- CSV parsing and deduplication (invariants)
- Role access control (completeness properties)

Each property test runs a minimum of 100 iterations and is tagged with the format:
**Feature: production-readiness-upgrade, Property {N}: {description}**

### E2E Tests (Playwright)

- Admin login flow (valid/invalid credentials)
- Role-restricted navigation (employee cannot reach /admin/team)
- Exit intent popup trigger and dismissal
- Blog post creation and publish flow
- Quote submission with real-time notification appearance

---
