# Design Document: SEO, Analytics & Growth Infrastructure

## Overview

This design covers the technical implementation of four pillars for the EcoExplores platform:

1. **Analytics Integration** — Plausible Analytics + Google Tag Manager (GA4) with conversion event tracking and UTM attribution
2. **SEO Completeness** — Structured data (FAQ, AggregateRating, LocalBusiness, Offer), meta descriptions, canonical URLs, breadcrumbs, robots.txt, image alt text
3. **Performance Optimization** — Homepage settings batch consolidation, Cloudflare-compatible cache headers, Next.js Image `sizes` attributes
4. **Marketing Infrastructure** — Social sharing (updated), newsletter email capture, Google Maps embed

The design integrates with the existing Next.js 15 App Router architecture, Supabase backend, and ISR (60s revalidation) strategy. All analytics scripts are conditionally loaded based on environment variables, ensuring zero impact when unconfigured.

## Architecture

### High-Level Component Flow

```mermaid
graph TD
    subgraph "Root Layout (app/layout.tsx)"
        A[AnalyticsProvider] --> B[PlausibleScript]
        A --> C[GTMScript + noscript]
        A --> D[UTMCapture]
    end

    subgraph "PageShell (server component)"
        E[BreadcrumbNav]
        F[PublicNav]
        G[Footer]
    end

    subgraph "Page-Level SEO (generateMetadata)"
        H[Meta Description]
        I[Canonical URL]
    end

    subgraph "JSON-LD Blocks (server-rendered)"
        J[TouristTrip + AggregateRating]
        K[FAQPage]
        L[LocalBusiness]
        M[BreadcrumbList]
        N[Offer]
    end

    subgraph "Marketing Components"
        O[ShareButtons v2]
        P[NewsletterCapture]
        Q[GoogleMapsEmbed]
    end

    subgraph "Utilities"
        R[trackEvent]
        S[generateMetaDescription]
        T[generateCanonicalUrl]
    end
```

### Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| Analytics scripts in root layout via client component wrapper | Ensures scripts load on every public page; client component needed for `<Script>` strategy and `usePathname()` filtering |
| Conditional CSP via `next.config.mjs` headers function | GTM requires additional CSP domains; we check env vars at config time to avoid unnecessary CSP relaxation |
| JSON-LD as separate `<script>` tags per schema type | Google recommends one JSON-LD block per entity; keeps generation modular and testable |
| `trackEvent` as a standalone utility (not a hook) | Can be called from event handlers, form callbacks, and non-React contexts; no component coupling |
| UTM capture in sessionStorage (not cookies) | Privacy-friendly, no consent needed, auto-expires with session, aligns with Plausible philosophy |
| Newsletter subscribers in dedicated Supabase table | Clean separation from contacts/quotes; simple schema enables future Brevo/Mailchimp sync |
| Breadcrumb config as a path-based mapping | Avoids prop drilling; server component reads path and generates hierarchy |

## Components and Interfaces

### New Files

```
app/
├── components/
│   ├── analytics/
│   │   ├── AnalyticsProvider.tsx    # Client wrapper: Plausible + GTM scripts
│   │   ├── UTMCapture.tsx           # Client: reads URL params → sessionStorage
│   │   └── TrackPageView.tsx        # Client: fires package_viewed on tour pages
│   ├── seo/
│   │   ├── BreadcrumbNav.tsx        # Server: visible breadcrumb UI + JSON-LD
│   │   └── GoogleMapsEmbed.tsx      # Server: responsive iframe
│   ├── NewsletterCapture.tsx        # Client: email form + Supabase insert
│   └── ShareButtons.tsx             # (UPDATED) Remove LinkedIn/Twitter, add WhatsApp share
├── app/
│   ├── robots.ts                    # Dynamic robots.txt generation
│   └── api/
│       └── newsletter/
│           └── route.ts             # POST endpoint for newsletter subscription
├── lib/
│   ├── analytics/
│   │   └── track-event.ts           # trackEvent() utility
│   ├── seo/
│   │   ├── tour-jsonld.ts           # (UPDATED) Add aggregateRating, FAQ generation
│   │   ├── local-business-jsonld.ts # LocalBusiness schema generator
│   │   ├── offer-jsonld.ts          # Offer schema generator
│   │   ├── faq-jsonld.ts            # FAQ schema generator
│   │   ├── meta-description.ts     # Meta description generators
│   │   └── canonical.ts            # Canonical URL utility
│   └── utm.ts                       # UTM parsing + sessionStorage helpers
```

### Modified Files

| File | Changes |
|------|---------|
| `app/layout.tsx` | Add `<AnalyticsProvider>` wrapping body children |
| `app/page.tsx` | Consolidate to single `getSettingsBatch()`, add LocalBusiness JSON-LD, Offer JSON-LD, NewsletterCapture |
| `app/tours/[slug]/page.tsx` | Add FAQ JSON-LD, AggregateRating in TouristTrip, BreadcrumbNav, ShareButtons, `package_viewed` tracking |
| `app/contact/page.tsx` | Add LocalBusiness JSON-LD, GoogleMapsEmbed, BreadcrumbNav |
| `app/blog/[slug]/page.tsx` | Add ShareButtons, NewsletterCapture, BreadcrumbNav |
| `components/PageShell.tsx` | Add BreadcrumbNav slot |
| `components/QuoteWizard.tsx` | Attach UTM data to submission payload, fire `quote_submitted` event |
| `components/WhatsAppFloat.tsx` | Fire `whatsapp_clicked` event |
| `components/ExitIntentPopup.tsx` | Fire `exit_popup_shown` event |
| `next.config.mjs` | Add conditional CSP for GTM/Maps, cache headers for ISR + static |
| `components/ImageFrame.tsx` | Add `sizes` prop passthrough with sensible default |

### Component Interfaces

```typescript
// lib/analytics/track-event.ts
export function trackEvent(
  eventName: string,
  props?: Record<string, string>
): void;

// lib/seo/canonical.ts
export function generateCanonicalUrl(path: string): string;

// lib/seo/meta-description.ts
export function tourMetaDescription(pkg: TourPackage): string;
export function blogMetaDescription(post: BlogPost): string;

// lib/seo/faq-jsonld.ts
export function generateFaqJsonLd(pkg: TourPackage): object | null;

// lib/seo/local-business-jsonld.ts
export function generateLocalBusinessJsonLd(
  settings: Record<string, string>
): object;

// lib/seo/offer-jsonld.ts
export function generateOfferJsonLd(
  settings: Record<string, string>,
  serverTime: Date
): object | null;

// lib/utm.ts
export function captureUTMParams(searchParams: URLSearchParams): void;
export function getStoredUTM(): Record<string, string> | null;

// components/analytics/AnalyticsProvider.tsx
interface AnalyticsProviderProps {
  plausibleDomain?: string;
  gtmId?: string;
  children: React.ReactNode;
}

// components/seo/BreadcrumbNav.tsx
interface BreadcrumbItem {
  label: string;
  href?: string; // undefined = current page (last item)
}
interface BreadcrumbNavProps {
  items: BreadcrumbItem[];
}

// components/NewsletterCapture.tsx
// No props — self-contained client component

// components/seo/GoogleMapsEmbed.tsx
interface GoogleMapsEmbedProps {
  query: string; // Business name or address for embed URL
  title?: string;
}
```

## Data Models

### New Table: `newsletter_subscribers`

```sql
CREATE TABLE newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(320) NOT NULL,
  page_url VARCHAR(2048),
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT newsletter_subscribers_email_unique UNIQUE (email)
);

-- RLS: anon can INSERT, service_role can SELECT/DELETE
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_insert_newsletter"
  ON newsletter_subscribers FOR INSERT
  TO anon WITH CHECK (true);

CREATE POLICY "service_role_all_newsletter"
  ON newsletter_subscribers FOR ALL
  TO service_role USING (true);
```

### Modified Table: `quote_requests`

```sql
ALTER TABLE quote_requests
  ADD COLUMN utm_data JSONB DEFAULT NULL;

-- utm_data shape: { "utm_source": "...", "utm_medium": "...", ... }
```

### New Site Settings Keys

| Key | Type | Default | Purpose |
|-----|------|---------|---------|
| `business_latitude` | text | `31.1048` | LocalBusiness geo |
| `business_longitude` | text | `77.1734` | LocalBusiness geo |
| `business_hours_json` | json | `[{"days":["Mo","Tu","We","Th","Fr","Sa"],"opens":"09:00","closes":"18:00"}]` | Opening hours |
| `maps_embed_query` | text | `EcoExplores, Shimla, Himachal Pradesh` | Google Maps embed query |

### Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | No | Plausible tracking domain |
| `NEXT_PUBLIC_GTM_ID` | No | Google Tag Manager container ID |
| `NEXT_PUBLIC_SITE_URL` | Yes (build) | Base URL for canonical URLs, sitemap, breadcrumbs |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Plausible Script Conditional Rendering

*For any* string value of `plausibleDomain`: if the string is empty or composed entirely of whitespace, the AnalyticsProvider shall not render a Plausible script element; if the string contains at least one non-whitespace character, the rendered script's `data-domain` attribute shall equal that string exactly.

**Validates: Requirements 1.2, 1.4**

### Property 2: trackEvent Dispatch Correctness

*For any* event name string and optional props object, calling `trackEvent` shall: dispatch to `window.plausible()` if and only if Plausible is configured, dispatch to `window.dataLayer.push()` if and only if GTM is configured, and never throw an error regardless of which services are configured or unconfigured.

**Validates: Requirements 3.6, 3.7**

### Property 3: UTM Parameter Parsing and Filtering

*For any* URL search params string containing query parameters with the `utm_` prefix, `captureUTMParams` shall persist only the five recognized keys (utm_source, utm_medium, utm_campaign, utm_term, utm_content), ignore all other `utm_`-prefixed keys, and truncate each persisted value to a maximum of 256 characters.

**Validates: Requirements 4.1, 4.6**

### Property 4: UTM Parameter Merge Semantics

*For any* two sets of UTM parameters A (already stored) and B (newly arrived), applying B shall overwrite only the keys present in B while retaining all keys from A that are not present in B.

**Validates: Requirements 4.2**

### Property 5: Tour Meta Description Generation

*For any* TourPackage with a non-empty name, destination, and durationDays, `tourMetaDescription` shall return a string that: contains the package name, contains the destination label, contains the duration, is between 50 and 160 characters inclusive, and is truncated at the last complete word boundary.

**Validates: Requirements 5.1, 5.2**

### Property 6: Blog Meta Description Generation

*For any* BlogPost with a non-empty excerpt (or body as fallback), `blogMetaDescription` shall return a string between 50 and 160 characters that is truncated at the last complete word boundary without cutting mid-word.

**Validates: Requirements 5.3, 5.4**

### Property 7: Meta Description Uniqueness for Tours

*For any* two distinct TourPackages (differing in at least one of: name, slug, destination, or durationDays), `tourMetaDescription` shall produce different output strings.

**Validates: Requirements 5.6**

### Property 8: Canonical URL Normalization

*For any* path string (potentially containing uppercase characters, query parameters, hash fragments, or trailing slashes), `generateCanonicalUrl` shall return a fully-qualified URL that: starts with `NEXT_PUBLIC_SITE_URL`, contains no double slashes after the protocol, uses only lowercase path characters, contains no query parameters or hash fragments, and has no trailing slash (except root `/`).

**Validates: Requirements 6.1, 6.2, 6.3, 6.4**

### Property 9: FAQ JSON-LD Generation Validity

*For any* TourPackage: if 3 or more of the FAQ source fields (bestSeason, inclusions, difficulty, groupSizeMin/Max, durationDays) are non-empty, `generateFaqJsonLd` shall return an object with `@type: "FAQPage"` and a `mainEntity` array of 3–6 items each having `@type: "Question"` with a `name` and `acceptedAnswer` of `@type: "Answer"`; if fewer than 3 source fields are non-empty, it shall return null.

**Validates: Requirements 7.1, 7.2, 7.5, 7.6**

### Property 10: FAQ Answer Content Correctness

*For any* non-empty field value used in FAQ generation, the corresponding `acceptedAnswer.text` string shall contain that field value as a substring within a complete natural-language sentence.

**Validates: Requirements 7.3**

### Property 11: AggregateRating Computation

*For any* non-empty array of testimonial ratings (integers 1–5), the generated `aggregateRating` object shall have: `ratingValue` equal to the arithmetic mean rounded to one decimal place, `reviewCount` equal to the array length, `bestRating` of 5, and `worstRating` of 1. For an empty array, no `aggregateRating` property shall be present.

**Validates: Requirements 8.1, 8.2, 8.3, 8.5**

### Property 12: LocalBusiness Schema Completeness

*For any* settings map: each non-empty value among (contact_phone, contact_email, contact_address, business_latitude, business_longitude) shall appear in the corresponding LocalBusiness schema property; each empty or missing key shall result in that property being omitted from the output (not rendered as empty string).

**Validates: Requirements 9.2, 9.3, 9.6**

### Property 13: Breadcrumb Consistency

*For any* array of BreadcrumbItems, the generated BreadcrumbList JSON-LD shall have the same number of `itemListElement` entries as the visible breadcrumb items, with matching `name` values in the same positional order, and each item's URL (except the last) shall match the corresponding visible link's `href`.

**Validates: Requirements 10.2, 10.4**

### Property 14: Share URL Formatting

*For any* page title and URL string, the WhatsApp share href shall contain both the URL-encoded title and URL-encoded page URL, and the Facebook share href shall contain the URL-encoded page URL in the `facebook.com/sharer/sharer.php?u=` format.

**Validates: Requirements 16.3, 16.4**

### Property 15: Email Validation Rejection

*For any* string that does not match the pattern `local-part@domain` where domain contains at least one dot and a TLD of ≥2 characters, the newsletter form shall reject the submission with an inline error and shall not make a database request.

**Validates: Requirements 17.6**

### Property 16: Offer Schema Conditional Generation

*For any* combination of urgency settings and server time: if `urgency_enabled` is not `"true"`, OR `urgency_headline` is empty, OR `urgency_deadline` represents a date in the past relative to server time, then `generateOfferJsonLd` shall return null; otherwise it shall return an Offer object with `name` matching the headline, `validThrough` as an ISO 8601 date string matching the deadline, `availability` of `https://schema.org/LimitedAvailability`, and `seller.name` of `"EcoExplores"`.

**Validates: Requirements 19.1, 19.2, 19.4, 19.5, 19.6**

## Error Handling

| Scenario | Handling Strategy |
|----------|-------------------|
| Analytics script fails to load (network error) | Silent failure — no user impact, no error boundary triggered |
| `trackEvent` called before scripts loaded | Guard with `typeof window.plausible === 'function'` / `Array.isArray(window.dataLayer)` checks; silently skip |
| `NEXT_PUBLIC_SITE_URL` missing at build | `env-check.mjs` throws build error with descriptive message |
| Newsletter insert fails (DB unreachable) | API route returns 500; client shows inline retry-able error |
| Newsletter duplicate email (unique constraint) | API route catches unique violation, returns 200 with success (idempotent) |
| FAQ generation with <3 valid fields | Returns `null`; page renders without FAQ JSON-LD block |
| AggregateRating with no testimonials | Returns `undefined`; TouristTrip schema omits the property |
| Offer schema with past deadline | Returns `null`; homepage renders without Offer JSON-LD |
| Homepage settings batch fails | Error propagates to Next.js error boundary (existing behavior) |
| Google Maps iframe blocked by browser | Iframe shows blank; no JS error; title attribute provides context |
| Clipboard API unavailable | ShareButtons shows fallback selectable text URL |
| sessionStorage unavailable (private browsing edge cases) | UTM capture wraps in try/catch; silently skips without blocking page |

## Testing Strategy

### Property-Based Tests (fast-check)

The project will use **fast-check** as the property-based testing library (TypeScript-native, zero dependencies, integrates with any test runner). Each property test runs a minimum of **100 iterations**.

Tests will be organized in `__tests__/properties/` with files mirroring the `lib/` structure:

| Test File | Properties Covered |
|-----------|-------------------|
| `seo/meta-description.property.test.ts` | Properties 5, 6, 7 |
| `seo/canonical.property.test.ts` | Property 8 |
| `seo/faq-jsonld.property.test.ts` | Properties 9, 10 |
| `seo/aggregate-rating.property.test.ts` | Property 11 |
| `seo/local-business-jsonld.property.test.ts` | Property 12 |
| `seo/offer-jsonld.property.test.ts` | Property 16 |
| `seo/breadcrumb.property.test.ts` | Property 13 |
| `analytics/track-event.property.test.ts` | Property 2 |
| `analytics/plausible-render.property.test.ts` | Property 1 |
| `utm/utm-capture.property.test.ts` | Properties 3, 4 |
| `components/share-buttons.property.test.ts` | Property 14 |
| `components/newsletter.property.test.ts` | Property 15 |

Each test file tags properties with:
```typescript
// Feature: seo-analytics-growth, Property 8: Canonical URL Normalization
```

### Unit Tests (example-based)

Unit tests cover specific examples, edge cases, and integration points not suited for PBT:

- GTM script rendering (with/without env var)
- Plausible admin path exclusion
- Conversion event firing on specific user actions
- Robots.txt content structure
- Cache header configuration
- Image sizes prop passthrough
- Newsletter success/error UI states
- Google Maps embed accessibility attributes

### Integration Tests

- Homepage renders with single settings batch query (no N+1)
- Tour page includes all JSON-LD blocks (TouristTrip, FAQ, Breadcrumb)
- Quote submission includes UTM data from sessionStorage
- Newsletter API endpoint handles duplicate emails gracefully
- CSP headers include GTM domains only when configured

### Test Runner Configuration

```json
{
  "devDependencies": {
    "fast-check": "^3.x",
    "vitest": "^2.x",
    "@testing-library/react": "^16.x"
  }
}
```

Property tests use `vitest` with `fast-check` arbitraries. Minimum 100 iterations per property. Tests run in CI on every PR.

