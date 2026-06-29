# Implementation Plan: SEO, Analytics & Growth Infrastructure

## Overview

This plan implements four pillars for the EcoExplores platform: analytics integration (Plausible + GTM with conversion tracking), SEO completeness (structured data, meta descriptions, canonical URLs, breadcrumbs, robots.txt), performance optimization (batch fetching, cache headers, image sizes), and marketing infrastructure (social sharing, newsletter capture, Google Maps embed). Tasks are ordered so foundational utilities come first, followed by integration into pages, and finally wiring everything together.

## Tasks

- [ ] 1. Set up analytics utilities and provider
  - [x] 1.1 Create `lib/analytics/track-event.ts` utility
    - Implement `trackEvent(eventName: string, props?: Record<string, string>): void`
    - Guard with `typeof window !== 'undefined'` and check `window.plausible` / `window.dataLayer` existence
    - Dispatch to Plausible via `window.plausible(eventName, { props })` if configured
    - Dispatch to GTM via `window.dataLayer.push({ event: eventName, ...props })` if configured
    - Never throw errors regardless of configuration state
    - _Requirements: 3.6, 3.7_

  - [x] 1.2 Create `components/analytics/AnalyticsProvider.tsx` client component
    - Accept `plausibleDomain` and `gtmId` props (from env vars passed by layout)
    - Conditionally render Plausible `<Script>` with `src="https://plausible.io/js/script.js"`, `data-domain` attribute, `defer`, strategy `afterInteractive`
    - Conditionally render GTM `<script>` snippet initializing `window.dataLayer` and loading GTM container
    - Render GTM `<noscript>` iframe for no-JS fallback
    - Use `usePathname()` to exclude rendering on `/admin` paths
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3_

  - [x] 1.3 Create `components/analytics/UTMCapture.tsx` client component
    - On mount, parse `window.location.search` for recognized UTM keys (utm_source, utm_medium, utm_campaign, utm_term, utm_content)
    - Truncate each value to 256 characters
    - Merge into sessionStorage (overwrite only keys present in new URL, retain others)
    - Ignore unrecognized `utm_`-prefixed keys
    - Wrap in try/catch for sessionStorage unavailability
    - _Requirements: 4.1, 4.2, 4.6_

  - [x] 1.4 Create `lib/utm.ts` helper functions
    - `captureUTMParams(searchParams: URLSearchParams): void` — parsing + storage logic
    - `getStoredUTM(): Record<string, string> | null` — retrieves stored UTM from sessionStorage, returns only non-empty keys
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6_

  - [x] 1.5 Write property tests for `trackEvent` utility
    - **Property 2: trackEvent Dispatch Correctness**
    - **Validates: Requirements 3.6, 3.7**

  - [x] 1.6 Write property tests for UTM parsing and merge
    - **Property 3: UTM Parameter Parsing and Filtering**
    - **Property 4: UTM Parameter Merge Semantics**
    - **Validates: Requirements 4.1, 4.2, 4.6**

- [ ] 2. Implement SEO utility functions
  - [x] 2.1 Create `lib/seo/meta-description.ts`
    - `tourMetaDescription(pkg: TourPackage): string` — concatenate name, destination label, duration, then first portion of description; truncate at last complete word ≤160 chars; ensure ≥50 chars
    - `blogMetaDescription(post: BlogPost): string` — use excerpt (or body fallback); truncate at last complete word ≤160 chars
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 2.2 Create `lib/seo/canonical.ts`
    - `generateCanonicalUrl(path: string): string` — use `NEXT_PUBLIC_SITE_URL` as base, lowercase path, strip query params/hash/trailing slash (except root `/`), no double slashes
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 2.3 Create `lib/seo/faq-jsonld.ts`
    - `generateFaqJsonLd(pkg: TourPackage): object | null` — generate FAQ from bestSeason, inclusions, difficulty, groupSizeMin/Max, durationDays
    - Return null if fewer than 3 fields are non-empty
    - Generate 3–6 Q&A pairs with natural-language answers containing field values
    - Use `@type: "FAQPage"` with `mainEntity` array
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 2.4 Create `lib/seo/local-business-jsonld.ts`
    - `generateLocalBusinessJsonLd(settings: Record<string, string>): object`
    - Set `@type: "TravelAgency"`, include address, phone, email, geo, openingHours from settings
    - Omit properties with empty/missing values
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

  - [x] 2.5 Create `lib/seo/offer-jsonld.ts`
    - `generateOfferJsonLd(settings: Record<string, string>, serverTime: Date): object | null`
    - Return null if urgency_enabled !== "true", urgency_headline is empty, or urgency_deadline is in the past
    - Otherwise return Offer schema with name, validThrough (ISO 8601), availability LimitedAvailability, seller EcoExplores
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 19.6_

  - [x] 2.6 Write property tests for meta description generators
    - **Property 5: Tour Meta Description Generation**
    - **Property 6: Blog Meta Description Generation**
    - **Property 7: Meta Description Uniqueness for Tours**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.6**

  - [x] 2.7 Write property tests for canonical URL utility
    - **Property 8: Canonical URL Normalization**
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4**

  - [x] 2.8 Write property tests for FAQ JSON-LD generation
    - **Property 9: FAQ JSON-LD Generation Validity**
    - **Property 10: FAQ Answer Content Correctness**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.5, 7.6**

  - [x] 2.9 Write property tests for AggregateRating computation
    - **Property 11: AggregateRating Computation**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.5**

  - [x] 2.10 Write property tests for LocalBusiness schema
    - **Property 12: LocalBusiness Schema Completeness**
    - **Validates: Requirements 9.2, 9.3, 9.6**

  - [x] 2.11 Write property tests for Offer schema
    - **Property 16: Offer Schema Conditional Generation**
    - **Validates: Requirements 19.1, 19.2, 19.4, 19.5, 19.6**

- [x] 3. Checkpoint - Ensure all utility tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implement UI components
  - [x] 4.1 Create `components/seo/BreadcrumbNav.tsx` server component
    - Accept `items: BreadcrumbItem[]` prop (label + optional href)
    - Render `<nav aria-label="Breadcrumb">` with `<ol>` list, ">" separators
    - Last item rendered as plain text, preceding items as `<Link>` elements
    - Also render BreadcrumbList JSON-LD script tag with matching data
    - Position below nav, above page content
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

  - [x] 4.2 Write property test for breadcrumb consistency
    - **Property 13: Breadcrumb Consistency**
    - **Validates: Requirements 10.2, 10.4**

  - [x] 4.3 Create `components/ShareButtons.tsx` client component (update existing or create new)
    - Render WhatsApp, Facebook, and Copy Link buttons
    - WhatsApp: open `https://wa.me/?text={encodedTitle}%20{encodedUrl}` in new tab
    - Facebook: open `https://www.facebook.com/sharer/sharer.php?u={encodedUrl}` in new tab
    - Copy Link: use `navigator.clipboard.writeText()`, show "Link copied!" for 2 seconds
    - Fallback: show selectable text URL if clipboard API unavailable
    - Fire `whatsapp_clicked` event via trackEvent when WhatsApp share is clicked
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7_

  - [x] 4.4 Write property test for share URL formatting
    - **Property 14: Share URL Formatting**
    - **Validates: Requirements 16.3, 16.4**

  - [x] 4.5 Create `components/NewsletterCapture.tsx` client component
    - Render headline ("Get our Seasonal Himalayan Guide"), description (≤100 chars), email input, submit button
    - Client-side email validation (local-part@domain with dot and ≥2 char TLD)
    - On submit: POST to `/api/newsletter` endpoint
    - Show loading state (disabled button + spinner) during request
    - On success: replace form with confirmation message
    - On duplicate: show same success message (idempotent)
    - On error: show inline retry-able error message
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7, 17.8_

  - [x] 4.6 Write property test for email validation
    - **Property 15: Email Validation Rejection**
    - **Validates: Requirements 17.6**

  - [x] 4.7 Create `components/seo/GoogleMapsEmbed.tsx` server component
    - Accept `query` and optional `title` props
    - Render responsive iframe with Google Maps Embed API URL
    - 16:9 aspect ratio on desktop, 4:3 on mobile (via Tailwind aspect-ratio utilities)
    - Include descriptive `title` attribute for accessibility
    - _Requirements: 18.1, 18.2, 18.3, 18.5_

  - [x] 4.8 Create `components/analytics/TrackPageView.tsx` client component
    - Fire `package_viewed` event with `slug` prop on mount for tour pages
    - _Requirements: 3.5_

- [ ] 5. Implement database migrations and API routes
  - [x] 5.1 Create Supabase migration for `newsletter_subscribers` table
    - Create table with `id` (UUID PK), `email` (VARCHAR 320, UNIQUE), `page_url` (VARCHAR 2048), `subscribed_at` (TIMESTAMPTZ DEFAULT now())
    - Enable RLS: anon can INSERT, service_role can SELECT/DELETE
    - _Requirements: 17.3_

  - [x] 5.2 Create Supabase migration to add `utm_data` JSONB column to `quote_requests`
    - `ALTER TABLE quote_requests ADD COLUMN utm_data JSONB DEFAULT NULL`
    - _Requirements: 4.4_

  - [x] 5.3 Create `app/api/newsletter/route.ts` POST endpoint
    - Validate email format server-side
    - Insert into `newsletter_subscribers` with email and page_url
    - Handle unique constraint violation (return 200 success for duplicates)
    - Return 500 with error message on DB failure
    - _Requirements: 17.3, 17.5, 17.7_

  - [x] 5.4 Add new site_settings keys to seed/migration
    - Add `business_latitude`, `business_longitude`, `business_hours_json`, `maps_embed_query`
    - _Requirements: 9.3, 9.4, 18.1_

- [x] 6. Checkpoint - Ensure migrations and API tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Integrate analytics into root layout
  - [x] 7.1 Update `app/layout.tsx` to include AnalyticsProvider
    - Import and wrap body children with `<AnalyticsProvider>`
    - Pass `process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN` and `process.env.NEXT_PUBLIC_GTM_ID` as props
    - Include `<UTMCapture />` inside the provider
    - _Requirements: 1.1, 1.2, 2.1, 2.2, 4.1_

  - [x] 7.2 Update `next.config.mjs` with conditional CSP and cache headers
    - Add GTM domains to CSP script-src, connect-src, img-src when `NEXT_PUBLIC_GTM_ID` is set
    - Add Plausible domain to CSP connect-src when `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` is set
    - Add Google Maps to frame-src (`https://www.google.com`)
    - Add cache headers: `s-maxage=60, stale-while-revalidate=120` for ISR pages, `max-age=31536000, immutable` for `/_next/static/`
    - Add `CDN-Cache-Control: max-age=60` for ISR pages
    - Exclude `/admin` and `/api` from public caching
    - Preserve all existing security headers
    - _Requirements: 2.4, 2.5, 14.1, 14.2, 14.3, 14.4, 14.5, 18.4_

  - [x] 7.3 Add `NEXT_PUBLIC_SITE_URL` build-time validation to `lib/env-check.mjs`
    - Fail build with descriptive error if `NEXT_PUBLIC_SITE_URL` is empty or unset
    - _Requirements: 6.5_

- [ ] 8. Integrate SEO into pages
  - [x] 8.1 Update `app/page.tsx` (homepage) with batch optimization and structured data
    - Replace individual `settingValue()` calls with single `getSettingsBatch()` call
    - Add LocalBusiness JSON-LD script tag (fetch business settings in batch)
    - Add Offer JSON-LD script tag (conditional on urgency settings)
    - Add `NewsletterCapture` component after blog preview section
    - Add static meta description via `generateMetadata` export
    - Add canonical URL via metadata
    - _Requirements: 5.5, 6.1, 9.1, 13.1, 13.2, 13.3, 13.4, 13.5, 17.1, 19.1_

  - [x] 8.2 Update `app/tours/[slug]/page.tsx` with full SEO integration
    - Update `generateMetadata` to use `tourMetaDescription()` and `generateCanonicalUrl()`
    - Add FAQ JSON-LD via `generateFaqJsonLd()`
    - Update TouristTrip JSON-LD to include `aggregateRating` (fetch testimonials by destination)
    - Add `BreadcrumbNav` component (Home > Destinations > {destination} > {tour name})
    - Add `ShareButtons` component below hero section
    - Add `TrackPageView` component for `package_viewed` event
    - _Requirements: 3.5, 5.2, 6.1, 7.1, 8.1, 10.1, 16.1, 16.7_

  - [x] 8.3 Update `app/contact/page.tsx` with LocalBusiness and Maps
    - Add LocalBusiness JSON-LD script tag
    - Add `GoogleMapsEmbed` component
    - Add `BreadcrumbNav` component (Home > Contact)
    - Add meta description and canonical URL
    - _Requirements: 5.5, 6.1, 9.1, 10.1, 18.1, 18.4_

  - [x] 8.4 Update `app/blog/[slug]/page.tsx` with SEO and marketing
    - Update `generateMetadata` to use `blogMetaDescription()` and `generateCanonicalUrl()`
    - Add `ShareButtons` component at top of blog content
    - Add `NewsletterCapture` component after blog content
    - Add `BreadcrumbNav` component (Home > Blog > {post title})
    - _Requirements: 5.3, 5.4, 6.1, 10.1, 16.1, 17.1_

  - [x] 8.5 Add meta descriptions and canonical URLs to remaining pages
    - Update `app/about/page.tsx`, `app/consultation/page.tsx`, `app/quote/page.tsx`, `app/blog/page.tsx`, destination pages
    - Add static meta descriptions (50–160 chars) and canonical URLs via `generateMetadata`
    - Add `BreadcrumbNav` to each interior page
    - _Requirements: 5.1, 5.5, 6.1, 10.1_

  - [x] 8.6 Create `app/robots.ts` dynamic robots.txt
    - Use Next.js `robots.ts` metadata convention
    - Allow all user agents on all public pages
    - Disallow `/admin` and `/api`
    - Include `Sitemap: {NEXT_PUBLIC_SITE_URL}/sitemap.xml`
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ] 9. Integrate conversion events and UTM into forms
  - [x] 9.1 Update `components/QuoteWizard.tsx`
    - Import `getStoredUTM` from `lib/utm.ts`
    - Attach UTM data to submission payload (include in Supabase insert)
    - Fire `quote_submitted` event via `trackEvent` on successful submission
    - _Requirements: 3.1, 4.3, 4.5_

  - [x] 9.2 Update `components/WhatsAppFloat.tsx`
    - Fire `whatsapp_clicked` event via `trackEvent` on click
    - _Requirements: 3.3_

  - [x] 9.3 Update `components/ExitIntentPopup.tsx`
    - Fire `exit_popup_shown` event via `trackEvent` when popup is displayed
    - _Requirements: 3.4_

  - [x] 9.4 Add consultation_booked event tracking
    - Fire `consultation_booked` event on Cal.com booking confirmation callback or consultation form success
    - _Requirements: 3.2_

- [ ] 10. Image optimization improvements
  - [x] 10.1 Update `components/ImageFrame.tsx` with `sizes` prop
    - Add optional `sizes` prop with default `(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw`
    - Pass `sizes` through to underlying Next.js `<Image>` component
    - _Requirements: 15.1, 15.2_

  - [x] 10.2 Add appropriate `sizes` attributes across all pages
    - Hero images: `sizes="100vw"` with `priority={true}`
    - 3-column grids (gallery, blog): `sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"`
    - 2-column grids (package cards): `sizes="(max-width: 768px) 100vw, 50vw"`
    - Small avatars (≤64px): `sizes="64px"`
    - Set `loading="lazy"` on below-the-fold images without `priority`
    - _Requirements: 15.3, 15.4, 15.5, 15.6, 15.7, 15.8_

  - [x] 10.3 Improve image alt text across all pages
    - Tour hero: "{tour name} trek through {destination} mountains"
    - Destination cards: "Scenic landscape of {destination name}"
    - Gallery images: use `alt_text` from media_library, fallback to "{tour name} gallery photo"
    - Blog covers: "Cover image for {post title}"
    - Ensure no `<img>` has empty alt on public pages
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 11. Install test dependencies and configure test runner
  - [x] 11.1 Install `fast-check` and `vitest` with `@testing-library/react`
    - Add `fast-check`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` as devDependencies
    - Add `vitest.config.ts` with jsdom environment
    - Add `"test": "vitest --run"` script to package.json
    - _Requirements: Design testing strategy_

- [x] 12. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The project uses TypeScript with Next.js 15 App Router, Supabase, and Tailwind CSS
- All analytics scripts are conditionally loaded — zero impact when env vars are unset
- Cache headers are additive and do not override existing security headers

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.4", "2.1", "2.2", "2.3", "2.4", "2.5", "11.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.5", "1.6", "2.6", "2.7", "2.8", "2.9", "2.10", "2.11", "4.1", "4.7", "5.1", "5.2", "5.4"] },
    { "id": 2, "tasks": ["4.2", "4.3", "4.5", "4.8", "5.3", "7.3"] },
    { "id": 3, "tasks": ["4.4", "4.6", "7.1", "7.2"] },
    { "id": 4, "tasks": ["8.1", "8.6", "9.1", "10.1"] },
    { "id": 5, "tasks": ["8.2", "8.3", "8.4", "8.5", "9.2", "9.3", "9.4", "10.2", "10.3"] }
  ]
}
```
