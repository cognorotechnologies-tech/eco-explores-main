# Design Document: Admin Dashboard Upgrade

## Overview

This design transforms the existing admin dashboard (`app/admin/page.tsx`) from a basic stat-card layout into a revenue-driving operations hub. The current page fetches four counts via `Promise.all` and renders a flat activity feed. The upgrade adds pipeline visualization, revenue metrics, SLA alerts, charts, quick actions, and role-based visibility — all while maintaining the existing Next.js 15 App Router server-component architecture and Supabase data layer.

### Design Principles

1. **Server-first rendering** — Heavy data aggregation happens in the server component; only interactive widgets (filters, status advancement, load-more) are client components.
2. **Parallel data fetching** — All Supabase queries run concurrently via `Promise.all` to meet the 3-second load target.
3. **Zero heavy dependencies** — Charts use custom SVG components (no Recharts/Chart.js). Bundle stays lean.
4. **Progressive disclosure** — Role-based filtering happens at the data layer before rendering, not via CSS hiding.
5. **Mobile-first responsive** — Grid collapses to single column; pipeline switches to compact list view below 768px.

## Architecture

```mermaid
graph TD
    subgraph "Server Component (app/admin/page.tsx)"
        A[AdminDashboard] --> B[fetchDashboardData]
        B --> C[Promise.all - 8 parallel queries]
        C --> D[Transform & Aggregate]
        D --> E[Role Filter]
    end

    subgraph "Client Components"
        E --> F[PipelineWidget]
        E --> G[MetricsGrid]
        E --> H[ActivityTimeline]
        E --> I[QuickActionsPanel]
        E --> J[AlertsPanel]
        E --> K[ChartsSection]
    end

    subgraph "Data Layer"
        C --> L[(quote_requests)]
        C --> M[(tour_packages)]
        C --> N[(consultation_bookings)]
        C --> O[(activity_logs)]
        C --> P[(newsletter_subscribers)]
        C --> Q[(admin_users)]
    end

    F -->|"advance status"| R[PATCH /api/quotes/:id]
    H -->|"mark contacted"| R
    H -->|"load more"| S[GET /api/admin/activity]
```

### Component Hierarchy

```
AdminDashboard (Server Component)
├── MetricsGrid (Server Component)
│   ├── MetricCard (revenue, conversion, response time, subscribers)
│   └── TrendIndicator
├── AlertsPanel (Server Component)
│   ├── SLABreachList
│   └── UpcomingConsultations
├── PipelineWidget (Client Component - needs status advancement)
│   └── PipelineCard
├── QuickActionsPanel (Server Component)
│   ├── WhatsAppAction
│   ├── NewPackageLink
│   └── NewBlogLink
├── ChartsSection (Server Component)
│   ├── QuoteVolumeChart (SVG)
│   ├── DestinationChart (SVG)
│   └── UTMBreakdown
└── ActivityTimeline (Client Component - needs filtering + pagination)
    ├── ActivityFilter
    ├── ActivityEntry
    └── LoadMoreButton
```

## Components and Interfaces

### Data Fetching Layer

```typescript
// lib/admin/dashboard-data.ts

interface DashboardData {
  quotes: QuoteWithPackage[];
  previousPeriodQuotes: QuoteWithPackage[];
  consultations: ConsultationBooking[];
  activityLogs: ActivityLogWithActor[];
  subscriberCount: number;
  recentSubscriberCount: number;
  packages: TourPackageMinimal[];
}

interface QuoteWithPackage {
  id: string;
  fullName: string;
  phone: string;
  destination: Destination;
  packageId: string | null;
  groupSize: number;
  status: QuoteStatus;
  priority: 'normal' | 'high';
  createdAt: string;
  updatedAt: string;
  utmData: Record<string, string> | null;
  packagePriceFrom: number | null; // joined from tour_packages
}

interface TourPackageMinimal {
  id: string;
  name: string;
  priceFrom: number;
}

interface ConsultationBooking {
  id: string;
  fullName: string;
  phone: string;
  preferredTime: string;
  status: string;
}

interface ActivityLogWithActor {
  id: string;
  actorId: string;
  actorName: string;
  entityType: string;
  entityId: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

async function fetchDashboardData(): Promise<DashboardData> {
  // All queries run in parallel via Promise.all
}
```

### Aggregation Functions (Pure, Testable)

```typescript
// lib/admin/dashboard-metrics.ts

interface PipelineGroup {
  status: QuoteStatus;
  count: number;
  estimatedRevenue: number;
}

interface DestinationRevenue {
  destination: Destination;
  revenue: number;
  percentage: number;
}

interface DailyQuoteCount {
  date: string;
  dayLabel: string;
  count: number;
}

interface UTMGroup {
  source: string;
  count: number;
}

function groupByPipelineStatus(
  quotes: QuoteWithPackage[],
  defaultPricePerPerson: number
): PipelineGroup[];

function calculateConversionRate(quotes: QuoteWithPackage[]): number;

function calculateConversionTrend(
  currentQuotes: QuoteWithPackage[],
  previousQuotes: QuoteWithPackage[]
): number;

function calculateAverageResponseTime(quotes: QuoteWithPackage[]): number | null;

function formatResponseTime(minutes: number): string;

function groupRevenueByDestination(
  quotes: QuoteWithPackage[],
  defaultPricePerPerson: number
): DestinationRevenue[];

function getDailyQuoteCounts(quotes: QuoteWithPackage[], days: number): DailyQuoteCount[];

function getDestinationCounts(quotes: QuoteWithPackage[]): DestinationRevenue[];

function groupByUTMSource(quotes: QuoteWithPackage[]): UTMGroup[];

function isPriorityQuote(quote: QuoteWithPackage): boolean;

function isSLABreached(quote: QuoteWithPackage, now: Date, thresholdHours: number): boolean;

function getNextStatus(current: QuoteStatus): QuoteStatus | null;

function formatRelativeTime(timestamp: string, now: Date): string;

function filterEventsByType(
  events: ActivityLogWithActor[],
  type: 'quotes' | 'content' | 'all'
): ActivityLogWithActor[];

function getVisibleWidgets(role: AdminRole): string[];

function filterConsultationsForUpcoming(
  consultations: ConsultationBooking[],
  now: Date
): ConsultationBooking[];
```

### Client Components

```typescript
// components/admin/dashboard/PipelineWidget.tsx
'use client';

interface PipelineWidgetProps {
  groups: PipelineGroup[];
  quotes: QuoteWithPackage[];
  showRevenue: boolean; // false for employees
}

// components/admin/dashboard/ActivityTimeline.tsx
'use client';

interface ActivityTimelineProps {
  initialEvents: ActivityLogWithActor[];
  totalCount: number;
}

// components/admin/dashboard/charts/QuoteVolumeChart.tsx
// Server component - pure SVG rendering

interface QuoteVolumeChartProps {
  data: DailyQuoteCount[];
}

// components/admin/dashboard/charts/DestinationChart.tsx
// Server component - pure SVG rendering

interface DestinationChartProps {
  data: DestinationRevenue[];
}
```

### API Endpoints

The existing `PATCH /api/quotes/[id]` endpoint handles status updates. A new endpoint is needed for paginated activity logs:

```typescript
// app/api/admin/activity/route.ts
// GET /api/admin/activity?offset=20&limit=20&type=quotes|content|all
```

## Data Models

### Database Queries (Executed in Parallel)

```sql
-- Q1: Quotes for current period (last 30 days) with package price join
SELECT qr.*, tp.price_from as package_price_from
FROM quote_requests qr
LEFT JOIN tour_packages tp ON qr.package_id = tp.id
WHERE qr.created_at >= now() - interval '30 days';

-- Q2: Quotes for previous period (30-60 days ago) for trend comparison
SELECT id, status, created_at
FROM quote_requests
WHERE created_at >= now() - interval '60 days'
  AND created_at < now() - interval '30 days';

-- Q3: Upcoming consultations (today and tomorrow)
SELECT id, full_name, phone, preferred_time, status
FROM consultation_bookings
WHERE preferred_time >= current_date
  AND preferred_time < current_date + interval '2 days'
ORDER BY preferred_time ASC;

-- Q4: Recent activity logs with actor names (last 20)
SELECT al.*, au.name as actor_name
FROM activity_logs al
LEFT JOIN admin_users au ON al.actor_id = au.id
ORDER BY al.created_at DESC
LIMIT 20;

-- Q5: Newsletter subscriber total count
SELECT count(*) FROM newsletter_subscribers;

-- Q6: Newsletter subscribers added in last 7 days
SELECT count(*) FROM newsletter_subscribers
WHERE subscribed_at >= now() - interval '7 days';

-- Q7: All active tour packages (for price lookup)
SELECT id, name, price_from FROM tour_packages WHERE is_active = true;

-- Q8: Total activity log count (for pagination)
SELECT count(*) FROM activity_logs;
```

### Supabase Implementation

```typescript
const supabase = await createClient();

const [
  quotesRes,
  prevQuotesRes,
  consultationsRes,
  activityRes,
  subscriberCountRes,
  recentSubsRes,
  packagesRes,
  activityCountRes,
] = await Promise.all([
  supabase
    .from('quote_requests')
    .select('*, tour_packages!left(price_from)')
    .gte('created_at', thirtyDaysAgo),
  supabase
    .from('quote_requests')
    .select('id, status, created_at')
    .gte('created_at', sixtyDaysAgo)
    .lt('created_at', thirtyDaysAgo),
  supabase
    .from('consultation_bookings')
    .select('id, full_name, phone, preferred_time, status')
    .gte('preferred_time', today)
    .lt('preferred_time', dayAfterTomorrow)
    .order('preferred_time'),
  supabase
    .from('activity_logs')
    .select('*, admin_users!left(name)')
    .order('created_at', { ascending: false })
    .limit(20),
  supabase
    .from('newsletter_subscribers')
    .select('*', { count: 'exact', head: true }),
  supabase
    .from('newsletter_subscribers')
    .select('*', { count: 'exact', head: true })
    .gte('subscribed_at', sevenDaysAgo),
  supabase
    .from('tour_packages')
    .select('id, name, price_from')
    .eq('is_active', true),
  supabase
    .from('activity_logs')
    .select('*', { count: 'exact', head: true }),
]);
```

### Role-Based Data Filtering

Role filtering happens in the server component before passing props to client components:

```typescript
const role = user.role; // from getCurrentAdminUser()

const visibleWidgets = getVisibleWidgets(role);
// Owner: all widgets
// Employee: ['pipeline-counts', 'sla-alerts', 'consultations', 'activity', 'quick-actions', 'quote-volume-chart']
// Employee excluded: ['revenue', 'conversion-rate', 'utm-breakdown', 'destination-revenue']
```

### Status Transition Map

```typescript
const STATUS_SEQUENCE: QuoteStatus[] = ['new', 'contacted', 'quoted', 'confirmed', 'cancelled'];

function getNextStatus(current: QuoteStatus): QuoteStatus | null {
  if (current === 'confirmed' || current === 'cancelled') return null;
  const idx = STATUS_SEQUENCE.indexOf(current);
  return STATUS_SEQUENCE[idx + 1] ?? null;
}
```

### Default Revenue Configuration

```typescript
const DEFAULT_PRICE_PER_PERSON = 5000; // INR, configurable via site_settings
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Pipeline revenue aggregation preserves totals

*For any* set of quote requests with associated package prices and group sizes, `groupByPipelineStatus` SHALL produce groups whose counts sum to the total number of quotes, and whose revenue per group equals the sum of (group_size × package_price_from) for each quote in that status, using the default price when no package is associated.

**Validates: Requirements 1.1, 1.2, 1.3**

### Property 2: Conversion rate calculation

*For any* non-empty set of quote requests, `calculateConversionRate` SHALL return a value equal to (count of quotes with status "confirmed" / total quote count) × 100, bounded between 0 and 100 inclusive.

**Validates: Requirements 2.1**

### Property 3: Conversion trend calculation

*For any* two sets of quote requests representing current and previous periods, `calculateConversionTrend` SHALL return the difference (current conversion rate − previous conversion rate).

**Validates: Requirements 2.2**

### Property 4: Average response time excludes unchanged quotes

*For any* set of quote requests, `calculateAverageResponseTime` SHALL compute the average only over quotes whose status is not "new" (i.e., quotes that have been acted upon), and SHALL return null when no such quotes exist.

**Validates: Requirements 3.1, 3.3**

### Property 5: Response time formatting

*For any* non-negative number of minutes, `formatResponseTime` SHALL produce a string matching the pattern `"{hours}h {minutes}m"` where hours = floor(input / 60) and minutes = input mod 60.

**Validates: Requirements 3.2**

### Property 6: Revenue by destination with percentages summing to 100

*For any* non-empty set of quote requests with positive total revenue, `groupRevenueByDestination` SHALL return entries for all three destinations (himachal, uttarakhand, ladakh) whose percentage values sum to 100 (within floating-point tolerance), and each percentage equals (destination_revenue / total_revenue) × 100.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 7: Pipeline quotes sorted by created_at descending

*For any* set of quote requests grouped by status, within each status group the quotes SHALL be ordered such that for any adjacent pair (a, b), a.createdAt >= b.createdAt.

**Validates: Requirements 5.3**

### Property 8: Priority quote classification

*For any* quote request, `isPriorityQuote` SHALL return true if and only if the quote's destination is "ladakh" OR the quote's priority field is "high".

**Validates: Requirements 5.4, 7.4**

### Property 9: Status transition sequence

*For any* quote status that is not "confirmed" or "cancelled", `getNextStatus` SHALL return the immediately following status in the sequence [new → contacted → quoted → confirmed]. For "confirmed" or "cancelled", it SHALL return null.

**Validates: Requirements 5.5**

### Property 10: SLA breach detection

*For any* quote request in "new" status, `isSLABreached` SHALL return true if and only if the elapsed time between the quote's `createdAt` and the current time exceeds the SLA threshold (4 hours).

**Validates: Requirements 7.1**

### Property 11: Consultation date filtering

*For any* set of consultation bookings and a reference date (now), `filterConsultationsForUpcoming` SHALL return only those consultations whose `preferredTime` falls within the current calendar day or the next calendar day, and SHALL exclude all others.

**Validates: Requirements 8.1**

### Property 12: Daily quote volume aggregation

*For any* set of quote requests and a 7-day window, `getDailyQuoteCounts` SHALL return exactly 7 entries (one per day), where each entry's count equals the number of quotes whose `createdAt` falls within that calendar day, including zero for days with no quotes.

**Validates: Requirements 9.1, 9.4**

### Property 13: UTM source extraction and grouping

*For any* set of quote requests, `groupByUTMSource` SHALL categorize each quote by its `utm_data.utm_source` value, grouping quotes with null/missing utm_data under "Direct / Unknown", and the sum of all group counts SHALL equal the total number of input quotes.

**Validates: Requirements 11.1, 11.2, 11.3**

### Property 14: Relative timestamp formatting

*For any* timestamp and reference time (now), `formatRelativeTime` SHALL produce a human-readable relative string (e.g., "2 hours ago", "yesterday", "3 days ago") that correctly reflects the elapsed duration between the timestamp and now.

**Validates: Requirements 13.2**

### Property 15: Activity event type filtering

*For any* set of activity log entries and a filter type, `filterEventsByType` SHALL return only entries matching the filter ("quotes" → entity_type contains quote-related actions, "content" → blog/package actions, "all" → no filtering), and the result SHALL be a subset of the input.

**Validates: Requirements 13.4**

### Property 16: Role-based widget visibility

*For any* admin role, `getVisibleWidgets` SHALL return a list where: for role "owner" all widget identifiers are included, and for role "employee" the list excludes revenue figures, conversion rates, and UTM analytics widgets while including pipeline counts, SLA alerts, activity timeline, and quick actions.

**Validates: Requirements 14.1, 14.2, 14.3**

## Error Handling

| Scenario | Handling |
|----------|----------|
| Supabase query failure (any of the 8 parallel queries) | Catch per-query, render widget with "Unable to load" state; don't block entire dashboard |
| No quotes in period | Show zero-state metrics (0%, 0 revenue, empty pipeline) |
| No consultation bookings | Show "No upcoming consultations" message |
| Status advancement API failure | Show toast error via existing Toast component, revert optimistic UI |
| Activity log pagination failure | Show "Failed to load more" with retry button |
| Invalid/null package price | Fall back to `DEFAULT_PRICE_PER_PERSON` |
| User session expired mid-interaction | Redirect to `/admin/login` (handled by existing middleware) |

### Graceful Degradation Strategy

Each widget is independently rendered. If one query fails, only that widget shows an error state — the rest of the dashboard remains functional. This is achieved by wrapping each query result in a try/catch within the `Promise.allSettled` pattern:

```typescript
const results = await Promise.allSettled([...queries]);
// Each widget checks its own result status
```

## Testing Strategy

### Property-Based Tests (fast-check)

The project already has `fast-check` installed. Each correctness property maps to a single property-based test with minimum 100 iterations.

**Library:** `fast-check` (already in devDependencies)
**Runner:** `vitest --run`
**Location:** `__tests__/admin/dashboard-metrics.property.test.ts`

Each test is tagged with:
```typescript
// Feature: admin-dashboard-upgrade, Property {N}: {property_text}
```

**Configuration:** Minimum 100 iterations per property (`{ numRuns: 100 }`).

### Unit Tests (Example-Based)

**Location:** `__tests__/admin/dashboard-metrics.test.ts`

Cover:
- Trend indicator direction (positive → green up, negative → red down)
- Default period values (30 days)
- SLA warning color threshold
- WhatsApp link construction with phone number
- Empty state messages
- Status advancement button visibility per role

### Integration Tests

**Location:** `__tests__/admin/dashboard-api.test.ts`

Cover:
- `PATCH /api/quotes/[id]` status update + activity log creation
- `GET /api/admin/activity` pagination and filtering
- Newsletter subscriber count queries

### Visual/Responsive Tests

Manual verification checklist:
- Dashboard at 1440px, 1024px, 768px, 375px viewports
- Pipeline widget column → list transition at 768px
- Chart SVG scaling at various widths

### Bundle Size Verification

```bash
# Verify no charting library > 50KB gzipped
npx next build && npx @next/bundle-analyzer
```

Custom SVG chart components should add < 5KB to the bundle.
