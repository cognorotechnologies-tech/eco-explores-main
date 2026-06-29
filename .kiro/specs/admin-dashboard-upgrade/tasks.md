# Implementation Plan: Admin Dashboard Upgrade

## Overview

Transform the existing admin dashboard (`app/admin/page.tsx`) from a basic stat-card layout into a revenue-driving operations hub with pipeline visualization, revenue metrics, SLA alerts, custom SVG charts, quick actions, and role-based visibility. The implementation uses the existing Next.js 15 App Router server-component architecture, Supabase data layer, and Tailwind CSS styling.

## Tasks

- [x] 1. Create data layer and aggregation utilities
  - [x] 1.1 Create `lib/admin/dashboard-data.ts` with parallel data fetching
    - Define `DashboardData`, `QuoteWithPackage`, `ConsultationBooking`, `ActivityLogWithActor`, `TourPackageMinimal` interfaces
    - Implement `fetchDashboardData()` using `Promise.allSettled` for 8 parallel Supabase queries (quotes current/previous period, consultations, activity logs, subscriber counts, packages, activity count)
    - Use existing `createClient` from `lib/supabase/server` for session-aware queries
    - Handle per-query failures gracefully (return null/empty for failed queries)
    - _Requirements: 15.1, 15.2_

  - [x] 1.2 Create `lib/admin/dashboard-metrics.ts` with pure aggregation functions
    - Implement `groupByPipelineStatus(quotes, defaultPricePerPerson)` → `PipelineGroup[]`
    - Implement `calculateConversionRate(quotes)` → number (0-100)
    - Implement `calculateConversionTrend(currentQuotes, previousQuotes)` → number
    - Implement `calculateAverageResponseTime(quotes)` → number | null (in minutes)
    - Implement `formatResponseTime(minutes)` → string (e.g., "2h 34m")
    - Implement `groupRevenueByDestination(quotes, defaultPricePerPerson)` → `DestinationRevenue[]`
    - Implement `getDailyQuoteCounts(quotes, days)` → `DailyQuoteCount[]`
    - Implement `groupByUTMSource(quotes)` → `UTMGroup[]`
    - Implement `isPriorityQuote(quote)` → boolean
    - Implement `isSLABreached(quote, now, thresholdHours)` → boolean
    - Implement `getNextStatus(current)` → `QuoteStatus | null`
    - Implement `formatRelativeTime(timestamp, now)` → string
    - Implement `filterEventsByType(events, type)` → `ActivityLogWithActor[]`
    - Implement `getVisibleWidgets(role)` → string[]
    - Implement `filterConsultationsForUpcoming(consultations, now)` → `ConsultationBooking[]`
    - Export `DEFAULT_PRICE_PER_PERSON = 5000`
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 5.3, 5.4, 7.1, 8.1, 9.1, 11.1, 11.2, 11.3, 13.2, 13.4, 14.1, 14.2, 14.3_

  - [ ]* 1.3 Write property tests for pipeline revenue aggregation
    - **Property 1: Pipeline revenue aggregation preserves totals**
    - **Validates: Requirements 1.1, 1.2, 1.3**
    - Create `__tests__/admin/dashboard-metrics.property.test.ts`
    - Generate arbitrary `QuoteWithPackage[]` arrays with fast-check
    - Assert group counts sum to total quotes; revenue per group = sum of (groupSize × packagePriceFrom) using default when null

  - [ ]* 1.4 Write property tests for conversion rate and trend
    - **Property 2: Conversion rate calculation**
    - **Validates: Requirements 2.1**
    - Assert result equals (confirmed count / total) × 100, bounded [0, 100]
    - **Property 3: Conversion trend calculation**
    - **Validates: Requirements 2.2**
    - Assert result equals (current rate − previous rate)

  - [ ]* 1.5 Write property tests for response time and formatting
    - **Property 4: Average response time excludes unchanged quotes**
    - **Validates: Requirements 3.1, 3.3**
    - Assert only non-"new" quotes are included; returns null when none exist
    - **Property 5: Response time formatting**
    - **Validates: Requirements 3.2**
    - Assert output matches `"{hours}h {minutes}m"` pattern with correct math

  - [ ]* 1.6 Write property tests for destination revenue and daily counts
    - **Property 6: Revenue by destination with percentages summing to 100**
    - **Validates: Requirements 4.1, 4.2, 4.3**
    - Assert all three destinations present; percentages sum to 100 (±0.01 tolerance)
    - **Property 12: Daily quote volume aggregation**
    - **Validates: Requirements 9.1, 9.4**
    - Assert exactly 7 entries returned; counts match quotes per day including zeros

  - [ ]* 1.7 Write property tests for priority, SLA, status, and role visibility
    - **Property 8: Priority quote classification**
    - **Validates: Requirements 5.4, 7.4**
    - Assert true iff destination is "ladakh" OR priority is "high"
    - **Property 9: Status transition sequence**
    - **Validates: Requirements 5.5**
    - Assert correct next status in sequence; null for terminal states
    - **Property 10: SLA breach detection**
    - **Validates: Requirements 7.1**
    - Assert true iff elapsed time > threshold for "new" status quotes
    - **Property 16: Role-based widget visibility**
    - **Validates: Requirements 14.1, 14.2, 14.3**
    - Assert owner gets all widgets; employee excludes revenue/conversion/UTM

  - [ ]* 1.8 Write property tests for UTM grouping, relative time, event filtering, and consultations
    - **Property 13: UTM source extraction and grouping**
    - **Validates: Requirements 11.1, 11.2, 11.3**
    - Assert null/missing utm_data grouped under "Direct / Unknown"; group counts sum to total
    - **Property 14: Relative timestamp formatting**
    - **Validates: Requirements 13.2**
    - Assert output is a non-empty human-readable string reflecting elapsed duration
    - **Property 15: Activity event type filtering**
    - **Validates: Requirements 13.4**
    - Assert result is a subset of input matching the filter type
    - **Property 11: Consultation date filtering**
    - **Validates: Requirements 8.1**
    - Assert only today/tomorrow consultations returned

- [x] 2. Checkpoint - Ensure data layer tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 3. Build server-rendered dashboard widgets
  - [x] 3.1 Create `components/admin/dashboard/MetricsGrid.tsx` (Server Component)
    - Render 4 metric cards: total pipeline revenue, conversion rate with trend arrow, average response time with SLA warning color, newsletter subscriber count with 7-day growth
    - Use `TrendIndicator` sub-component for up/down arrows with green/red colors
    - Apply warning color when response time exceeds 4-hour SLA threshold
    - Accept `role` prop to conditionally hide revenue/conversion for employees
    - _Requirements: 1.1, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 12.1, 12.2, 14.1_

  - [x] 3.2 Create `components/admin/dashboard/AlertsPanel.tsx` (Server Component)
    - Display SLA breach count prominently with list of breaching quotes (name, destination, elapsed time)
    - Display high-priority "new" quotes as separate alerts regardless of elapsed time
    - Display upcoming consultations for today/tomorrow (name, time, status)
    - Show "No upcoming consultations" when empty
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4_

  - [x] 3.3 Create `components/admin/dashboard/QuickActionsPanel.tsx` (Server Component)
    - Render WhatsApp link pre-filled with most recent "new" quote's phone number
    - Disable WhatsApp action with "No pending quotes" when no "new" quotes exist
    - Render direct links to `/admin/packages` and `/admin/blog/new`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 3.4 Create `components/admin/dashboard/charts/QuoteVolumeChart.tsx` (Server Component)
    - Render SVG bar chart showing daily quote counts for last 7 days
    - Label each bar with day-of-week abbreviation
    - Render zero-height bars for days with no quotes
    - No external charting library — pure SVG with Tailwind classes
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [x] 3.5 Create `components/admin/dashboard/charts/DestinationChart.tsx` (Server Component)
    - Render SVG horizontal bar chart showing quote counts per destination
    - Display percentage share next to each bar segment
    - _Requirements: 10.1, 10.2, 10.3_

  - [x] 3.6 Create `components/admin/dashboard/charts/UTMBreakdown.tsx` (Server Component)
    - Render table/list of UTM sources with quote counts
    - Group null/missing utm_source under "Direct / Unknown"
    - Hidden from employees via role prop
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [x] 4. Build client-interactive components
  - [x] 4.1 Create `components/admin/dashboard/PipelineWidget.tsx` (Client Component)
    - Render columnar layout with one column per status (new, contacted, quoted, confirmed, cancelled)
    - Display count and total estimated value at top of each column
    - Order quotes within each column by `created_at` descending
    - Show color-coded high-priority indicator for Ladakh/high-priority quotes
    - Add "Advance" button that calls `PATCH /api/quotes/[id]` with next status
    - Hide revenue values when `showRevenue` prop is false (employee role)
    - Responsive: switch to compact list view below 768px
    - _Requirements: 1.4, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 15.3, 15.4_

  - [x] 4.2 Create `components/admin/dashboard/ActivityTimeline.tsx` (Client Component)
    - Display initial 20 events with relative timestamps and actor names
    - Show customer name, destination, group size for quote submission events
    - Add filter controls for event type (quotes, content, all)
    - Add "Load More" button that fetches from `GET /api/admin/activity`
    - Add "Mark as Contacted" button on quote entries in "new" status
    - _Requirements: 6.5, 6.6, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

  - [ ]* 4.3 Write unit tests for client components
    - Test PipelineWidget renders correct column counts and hides revenue for employees
    - Test ActivityTimeline filter controls and "Mark as Contacted" button visibility
    - Test responsive class application for mobile views
    - _Requirements: 5.1, 5.6, 13.4, 15.3, 15.4_

- [x] 5. Create API endpoint for activity pagination
  - [x] 5.1 Create `app/api/admin/activity/route.ts`
    - Implement `GET` handler accepting `offset`, `limit`, and `type` query params
    - Query `activity_logs` with actor name join, ordered by `created_at` DESC
    - Filter by entity_type based on `type` param (quotes, content, all)
    - Return paginated results with total count
    - Validate admin session before returning data
    - _Requirements: 13.4, 13.6_

  - [ ]* 5.2 Write property test for pipeline quote ordering
    - **Property 7: Pipeline quotes sorted by created_at descending**
    - **Validates: Requirements 5.3**
    - Assert within each status group, quotes are ordered by createdAt descending

- [x] 6. Checkpoint - Ensure all component and API tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Wire dashboard page together
  - [x] 7.1 Rewrite `app/admin/page.tsx` as the orchestrating server component
    - Import and call `fetchDashboardData()`
    - Import and call `getCurrentAdminUser()` for role-based filtering
    - Call `getVisibleWidgets(role)` to determine which widgets to render
    - Pass computed metrics to `MetricsGrid`, `AlertsPanel`, `PipelineWidget`, `QuickActionsPanel`, `ChartsSection`, `ActivityTimeline`
    - Wrap each widget section in error boundary / null-check for graceful degradation
    - Apply responsive grid layout: multi-column on desktop, single-column stacked on mobile (<768px)
    - _Requirements: 14.1, 14.2, 14.3, 15.1, 15.2, 15.3_

  - [ ]* 7.2 Write unit tests for dashboard page role filtering
    - Test that employee role hides revenue, conversion, UTM widgets
    - Test that owner role shows all widgets
    - Test graceful degradation when a query returns null
    - _Requirements: 14.1, 14.2, 14.3_

- [x] 8. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document (16 properties total)
- Unit tests validate specific examples and edge cases
- The project already has `fast-check`, `vitest`, and `@testing-library/react` installed — no new test dependencies needed
- All chart components use custom SVG (no Recharts/Chart.js) to stay under the 50KB gzipped limit
- The existing `PATCH /api/quotes/[id]` endpoint handles status updates; only a new activity pagination endpoint is needed
- `getCurrentAdminUser()` from `lib/auth/get-current-user.ts` provides the role for visibility filtering

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "1.4", "1.5", "1.6", "1.7", "1.8"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "5.1"] },
    { "id": 3, "tasks": ["4.1", "4.2", "5.2"] },
    { "id": 4, "tasks": ["4.3", "7.1"] },
    { "id": 5, "tasks": ["7.2"] }
  ]
}
```
