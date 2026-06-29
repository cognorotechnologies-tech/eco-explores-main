# Requirements Document

## Introduction

This document specifies the requirements for the SEO, Analytics, and Growth Infrastructure feature set for the EcoExplores Himalayan eco-tourism platform. The feature covers four pillars: privacy-friendly and standard analytics integration with conversion event tracking, comprehensive SEO completeness (structured data, meta descriptions, canonical URLs, breadcrumbs, robots.txt), performance quick wins (batch data fetching, cache headers, image optimization), and conversion/marketing infrastructure (social sharing, newsletter capture, Google Maps embed, offer schema). These improvements target the platform's biggest gap — marketing infrastructure — to drive organic traffic and enable data-driven growth decisions.

## Glossary

- **Platform**: The EcoExplores Next.js 15 web application comprising the Public_Site and Admin_Portal, deployed on Hostinger
- **Public_Site**: All customer-facing pages including homepage, tour detail pages, destination pages, blog, consultation, contact, about, and quote wizard
- **Analytics_Script**: A client-side JavaScript snippet that records page views and custom events to an analytics service
- **Plausible_Tracker**: The Plausible Analytics lightweight script (`script.js`) loaded from the Plausible CDN, configured via `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`
- **GTM_Container**: The Google Tag Manager container snippet that loads GA4 and manages event tags
- **Conversion_Event**: A named user action tracked in analytics (e.g., quote_submitted, consultation_booked, whatsapp_clicked, exit_popup_shown, package_viewed)
- **UTM_Parameters**: URL query parameters (utm_source, utm_medium, utm_campaign, utm_term, utm_content) that identify traffic sources
- **Meta_Description**: The HTML `<meta name="description">` tag providing a unique page summary for search engine result pages
- **Canonical_URL**: The `<link rel="canonical">` tag specifying the preferred URL for a page to prevent duplicate content issues
- **Structured_Data**: Schema.org vocabulary encoded as JSON-LD in `<script type="application/ld+json">` tags
- **FAQ_Schema**: Schema.org FAQPage structured data containing question-answer pairs
- **AggregateRating_Schema**: Schema.org AggregateRating structured data summarizing review scores
- **LocalBusiness_Schema**: Schema.org LocalBusiness structured data describing the business entity, address, and contact info
- **Offer_Schema**: Schema.org Offer structured data describing a promotional deal with price and availability
- **Breadcrumb_Nav**: A visible UI navigation element showing the page hierarchy path (e.g., Home > Destinations > Himachal > Tour Name)
- **Robots_File**: The `/robots.txt` file that instructs search engine crawlers on which paths to index
- **Cache_Header**: HTTP response headers (Cache-Control, CDN-Cache-Control) that control Cloudflare and browser caching behavior
- **Settings_Batch**: A single database query fetching multiple site_settings rows by key array via `getSettingsBatch()`
- **Social_Share_Buttons**: A UI component providing share links for WhatsApp, Facebook, and a copy-to-clipboard action
=- **Newsletter_Capture**: A UI compone/ ;,-ont with an email input field and call-to-action for collecting subscriber email addresses
- **Lead_Magnet**: A free downloadable resource ("Seasonal Himalayan Guide") offered in exchange for an email address
- **Google_Maps_Embed**: An iframe embedding Google Maps showing the business location on the contact page

---

## Requirements

### Requirement 1: Plausible Analytics Integration

**User Story:** As the business owner, I want privacy-friendly analytics tracking on all public pages, so that I can understand traffic patterns without compromising visitor privacy or requiring cookie consent banners.

#### Acceptance Criteria

1. WHEN the `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` environment variable is set to a non-empty, non-whitespace value, THE Platform SHALL include the Plausible_Tracker script in the `<head>` of every Public_Site page with `src` set to `https://plausible.io/js/script.js`
2. IF the `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` environment variable is empty, contains only whitespace, or is unset, THEN THE Platform SHALL omit the Plausible_Tracker script entirely without causing rendering errors on any page
3. THE Plausible_Tracker script SHALL load asynchronously with the `defer` attribute to avoid blocking page rendering
4. THE Plausible_Tracker script SHALL use the `data-domain` attribute set to the value of `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`
5. THE Platform SHALL NOT include the Plausible_Tracker script on any Admin_Portal page (paths under `/admin`)

---

### Requirement 2: Google Analytics 4 via Google Tag Manager

**User Story:** As the marketing team, I want GA4 tracking via Google Tag Manager on all public pages, so that I can measure user behavior, run A/B tests, and integrate with Google Ads.

#### Acceptance Criteria

1. WHEN the `NEXT_PUBLIC_GTM_ID` environment variable is set to a non-empty value, THE Platform SHALL inject the GTM_Container snippet (both the `<script>` in `<head>` and the `<noscript>` iframe immediately after the opening `<body>` tag) on every Public_Site page, using the environment variable value as the container ID
2. IF the `NEXT_PUBLIC_GTM_ID` environment variable is empty or unset, THEN THE Platform SHALL omit the GTM_Container snippet entirely without causing rendering errors
3. THE GTM_Container `<script>` tag SHALL load asynchronously and SHALL initialize the `dataLayer` array (via `window.dataLayer = window.dataLayer || []`) before the GTM script executes
4. WHEN the `NEXT_PUBLIC_GTM_ID` environment variable is set to a non-empty value, THE Platform SHALL update the Content-Security-Policy header to allow: scripts from `https://www.googletagmanager.com`, connections to `https://www.google-analytics.com` and `https://www.googletagmanager.com`, images from `https://www.google-analytics.com`, and frames from `https://www.googletagmanager.com`
5. IF the `NEXT_PUBLIC_GTM_ID` environment variable is empty or unset, THEN THE Platform SHALL NOT add GTM-related domains to the Content-Security-Policy header

---

### Requirement 3: Conversion Event Tracking

k b**User Story:** As the business owner, I want key user actions tracked as named events in both Plausible and GA4, so that I can measure conversion rates and optimize the funnel.

#### Acceptance Criteria

1. WHEN a visitor submits the quote wizard form and the server responds with a saved quote (no error), THE Platform SHALL fire a `quote_submitted` Conversion_Event to both Plausible and the GTM data layer
2. WHEN a visitor completes a booking via the Cal.com widget (receiving a booking confirmation callback) or submits the consultation form successfully (server responds without error), THE Platform SHALL fire a `consultation_booked` Conversion_Event to both Plausible and the GTM data layer
3. WHEN a visitor clicks the WhatsApp floating button or any WhatsApp link, THE Platform SHALL fire a `whatsapp_clicked` Conversion_Event to both Plausible and the GTM data layer
4. WHEN the exit intent popup is displayed to a visitor on a tour page, THE Platform SHALL fire an `exit_popup_shown` Conversion_Event to both Plausible and the GTM data layer
5. WHEN a visitor views a tour detail page, THE Platform SHALL fire a `package_viewed` Conversion_Event with a `slug` property set to the tour's URL slug, to both Plausible and the GTM data layer
6. THE Platform SHALL provide a reusable `trackEvent(eventName: string, props?: Record<string, string>)` utility function that dispatches events to Plausible via the `window.plausible()` API and to the GTM data layer via `window.dataLayer.push()`, sending to whichever service has its corresponding environment variable configured
7. IF one or both analytics services are not configured (environment variable empty or unset), THEN THE Platform SHALL silently skip dispatching to the unconfigured service without throwing errors or blocking the user action that triggered the event
8. THE Platform SHALL dispatch each Conversion_Event within 500 milliseconds of the triggering user action completing, without blocking or delaying the UI response to that action

---

### Requirement 4: UTM Parameter Capture on Lead Submissions

**User Story:** As the marketing team, I want UTM parameters stored with each quote submission, so that I can attribute leads to specific campaigns and traffic sources.

#### Acceptance Criteria

1. WHEN a visitor lands on any Public_Site page with one or more UTM_Parameters in the URL, THE Platform SHALL parse the recognized keys (utm_source, utm_medium, utm_campaign, utm_term, utm_content), truncate each value to a maximum of 256 characters, and persist the resulting key-value set in the browser sessionStorage for the duration of the visit
2. WHEN a visitor navigates to a Public_Site page with new UTM_Parameters while existing UTM_Parameters are already stored in sessionStorage, THE Platform SHALL overwrite only the keys present in the new URL and retain any previously stored keys that are not present in the new URL
3. WHEN a visitor submits the quote wizard form, THE Platform SHALL include the captured UTM_Parameters from sessionStorage in the submission payload, including only the keys that have non-empty values
4. THE Platform SHALL store UTM_Parameters in a `utm_data` JSONB column on the `quote_requests` table
5. IF no UTM_Parameters are present in the session at the time of form submission, THEN THE Platform SHALL submit the quote with a null `utm_data` value without blocking the submission
6. IF the URL contains query parameters with the `utm_` prefix but keys other than the five recognized keys (utm_source, utm_medium, utm_campaign, utm_term, utm_content), THEN THE Platform SHALL ignore those unrecognized parameters and not persist them

---

### Requirement 5: Per-Page Unique Meta Descriptions

**User Story:** As the SEO specialist, I want every public page to have a unique, descriptive meta description, so that search engines display relevant snippets and click-through rates improve.

#### Acceptance Criteria

1. THE Platform SHALL render a `<meta name="description">` tag with a unique Meta_Description between 50 and 160 characters for each public page (homepage, about, contact, consultation, quote, blog index, each destination page, each tour detail page, each blog post page)
2. WHEN a tour detail page is rendered, THE Platform SHALL generate a Meta_Description by concatenating the tour package name, destination label, and duration (e.g., "{name} – {duration} days in {destination}") followed by the first portion of the tour description, truncated at the last complete word that keeps total length at or below 160 characters
3. WHEN a blog post page is rendered, THE Platform SHALL use the blog post excerpt, truncated at the last complete word that keeps total length at or below 160 characters, as the Meta_Description
4. IF a blog post has no excerpt or an empty excerpt, THEN THE Platform SHALL use the first 160 characters of the blog post body (truncated at the last complete word) as the Meta_Description
5. THE Platform SHALL define a static Meta_Description for each fixed public page (homepage, about, contact, consultation, quote, blog index) via hardcoded values or site_settings entries, ensuring each is between 50 and 160 characters
6. THE Platform SHALL ensure no two public pages share an identical Meta_Description value

---

### Requirement 6: Canonical URLs on All Pages

**User Story:** As the SEO specialist, I want canonical URLs on every public page, so that search engines consolidate ranking signals and avoid indexing duplicate content.

#### Acceptance Criteria

1. THE Platform SHALL include a `<link rel="canonical">` tag in the `<head>` of every Public_Site page, where the tag value is a fully-qualified absolute URL (protocol + domain + path)
2. THE Canonical_URL SHALL use the `NEXT_PUBLIC_SITE_URL` environment variable as the base domain, with no trailing slash appended to the base value before the path is joined
3. THE Canonical_URL SHALL use the page's resolved path in lowercase without query parameters, hash fragments, or trailing slashes (except the root `/` which SHALL render as `{NEXT_PUBLIC_SITE_URL}/`)
4. WHEN a page is accessed with query parameters (e.g., UTM tags), THE Canonical_URL SHALL still point to the clean path without those parameters
5. IF the `NEXT_PUBLIC_SITE_URL` environment variable is empty or unset at build time, THEN THE Platform SHALL fail the build with an error message indicating that the variable is required for canonical URL generation

---

### Requirement 7: FAQ Structured Data on Tour Pages

**User Story:** As the SEO specialist, I want FAQ schema markup on tour detail pages, so that Google can display rich FAQ snippets in search results and increase visibility.

#### Acceptance Criteria

1. WHEN a tour detail page is rendered, THE Platform SHALL include FAQ_Schema Structured_Data as a JSON-LD script tag in the page, separate from the existing TouristTrip and BreadcrumbList JSON-LD blocks
2. THE FAQ_Schema SHALL contain a minimum of 3 and a maximum of 6 question-answer pairs, where each question is derived from the tour package fields: bestSeason, inclusions, difficulty, groupSizeMin/groupSizeMax, and durationDays
3. THE FAQ_Schema SHALL generate each answer as a complete natural-language sentence incorporating the corresponding field value (e.g., difficulty field value "Moderate" produces an answer such as "The difficulty level of this trek is Moderate.")
4. IF a source field used for a question-answer pair is empty or missing, THEN THE Platform SHALL omit that specific Q&A pair from the FAQ_Schema rather than including an empty answer, provided the total count does not fall below 3 pairs
5. IF fewer than 3 source fields contain non-empty values, THEN THE Platform SHALL not render the FAQ_Schema JSON-LD block for that tour page
6. THE FAQ_Schema SHALL conform to the Google Rich Results FAQ specification using `@type: "FAQPage"` with a `mainEntity` array where each item has `@type: "Question"`, a `name` property containing the question text, and an `acceptedAnswer` object with `@type: "Answer"` and a `text` property containing the answer text

---

### Requirement 8: AggregateRating Schema on Tour Pages

**User Story:** As the SEO specialist, I want aggregate rating schema on tour pages using testimonial data, so that Google can display star ratings in search results.

#### Acceptance Criteria

1. WHEN a tour detail page is rendered and testimonials exist for that tour's destination, THE Platform SHALL include AggregateRating_Schema Structured_Data as a JSON-LD script tag nested within the existing TouristTrip schema (as an `aggregateRating` property)
2. THE AggregateRating_Schema SHALL calculate the `ratingValue` as the arithmetic mean of all testimonial ratings (both featured and non-featured) for the tour's destination, rounded to one decimal place
3. THE AggregateRating_Schema SHALL set `reviewCount` to the total number of testimonials for the tour's destination
4. THE AggregateRating_Schema SHALL set `bestRating` to 5 and `worstRating` to 1
5. IF no testimonials exist for the tour's destination, THEN THE Platform SHALL omit the `aggregateRating` property from the TouristTrip schema entirely rather than displaying a zero rating

---

### Requirement 9: LocalBusiness Schema on Homepage and Contact Page

**User Story:** As the SEO specialist, I want LocalBusiness structured data on the homepage and contact page, so that Google displays business information in local search results and the knowledge panel.

#### Acceptance Criteria

1. THE Platform SHALL render a valid JSON-LD `<script type="application/ld+json">` block containing the LocalBusiness_Schema on both the homepage (`/`) and the contact page (`/contact`)
2. THE LocalBusiness_Schema SHALL include the following properties sourced from site_settings: business name (`name`: "EcoExplores"), street address (`address` as a `PostalAddress`), phone number (`telephone` from `contact_phone`), email (`email` from `contact_email`), and website URL (`url`)
3. THE LocalBusiness_Schema SHALL include the `geo` property as a `GeoCoordinates` object with `latitude` and `longitude` values sourced from site_settings keys `business_latitude` and `business_longitude`
4. THE LocalBusiness_Schema SHALL include `openingHoursSpecification` as an array of `OpeningHoursSpecification` objects, each specifying `dayOfWeek`, `opens` (HH:MM format), and `closes` (HH:MM format), sourced from site_settings
5. THE LocalBusiness_Schema SHALL set `@context` to `https://schema.org` and `@type` to `TravelAgency`
6. IF any required site_settings value (contact_phone, contact_email, or contact_address) is empty or missing, THEN THE Platform SHALL omit the corresponding property from the LocalBusiness_Schema rather than rendering an empty value
7. THE LocalBusiness_Schema output SHALL pass validation against Google's Rich Results Test with zero errors

---

### Requirement 10: Visible Breadcrumb Navigation

**User Story:** As a visitor, I want to see a breadcrumb trail on interior pages, so that I can understand my location in the site hierarchy and navigate back easily.

#### Acceptance Criteria

1. THE Platform SHALL display a visible Breadcrumb_Nav UI element on all interior Public_Site pages (tour detail, destination, blog post, about, contact, consultation, quote)
2. THE Breadcrumb_Nav SHALL show the hierarchical path from Home to the current page using a ">" separator between items (e.g., Home > Destinations > Himachal Pradesh > Tour Name), where the current page (last item) is rendered as plain text and all preceding items are rendered as navigable links
3. WHEN a user clicks a breadcrumb link (any item except the current page), THE Platform SHALL navigate to that ancestor page
4. THE Platform SHALL include BreadcrumbList JSON-LD Structured_Data on each page that displays breadcrumbs, with the same item names, hierarchy order, and URLs as the visible Breadcrumb_Nav, using the `NEXT_PUBLIC_SITE_URL` environment variable as the base for all breadcrumb item URLs
5. THE Breadcrumb_Nav SHALL be rendered inside a `<nav>` element with an `aria-label` attribute of "Breadcrumb" and use an ordered list (`<ol>`) for the breadcrumb items
6. THE Breadcrumb_Nav SHALL be positioned below the main navigation and above the page content area

---

### Requirement 11: Robots.txt File

**User Story:** As the SEO specialist, I want a robots.txt file served at the site root, so that search engine crawlers know which paths to index and can find the sitemap.

#### Acceptance Criteria

1. THE Platform SHALL serve a Robots_File at the `/robots.txt` URL path
2. THE Robots_File SHALL allow all user agents to crawl all public pages (User-agent: *, Allow: /)
3. THE Robots_File SHALL disallow crawling of the `/admin` path and `/api` path
4. THE Robots_File SHALL include a `Sitemap:` directive pointing to the full sitemap URL (`{NEXT_PUBLIC_SITE_URL}/sitemap.xml`)
5. THE Robots_File SHALL be generated dynamically using the Next.js `robots.ts` metadata convention to incorporate the correct site URL from environment variables

---

### Requirement 12: Image Alt Text Improvements

**User Story:** As the SEO specialist, I want all images on public pages to have descriptive, keyword-rich alt text, so that search engines can index image content and accessibility is improved.

#### Acceptance Criteria

1. THE Platform SHALL provide a non-empty `alt` attribute on every `<img>` element rendered on Public_Site pages
2. WHEN a tour hero image is displayed, THE Platform SHALL set the alt text to include the tour name and destination (e.g., "{tour name} trek through {destination} mountains")
3. WHEN a destination card image is displayed, THE Platform SHALL set the alt text to include the destination name and a descriptive phrase (e.g., "Scenic landscape of {destination name}")
4. WHEN a gallery image is displayed, THE Platform SHALL use the image's `alt_text` field from the media_library table if available, falling back to a descriptive default including the tour name (e.g., "{tour name} gallery photo")
5. WHEN a blog cover image is displayed, THE Platform SHALL set the alt text to include the blog post title (e.g., "Cover image for {post title}")

---

### Requirement 13: Homepage Settings Batch Optimization

**User Story:** As a developer, I want the homepage to fetch all required settings in a single database call, so that page load time is reduced and database connection usage is minimized.

#### Acceptance Criteria

1. THE Platform homepage SHALL fetch all required site_settings values (hero_headline, hero_subheadline, hero_image_id, urgency_enabled, urgency_deadline, urgency_headline, urgency_subtext, urgency_cta_text, contact_whatsapp, expert_photo_id, expert_name, expert_title, himachal_hero_image_id, uttarakhand_hero_image_id, ladakh_hero_image_id) using a single `getSettingsBatch()` call instead of multiple individual `settingValue()` calls
2. THE Platform homepage SHALL make no more than one query to the `site_settings` table during server-side rendering (excluding the PageShell component's own batch call)
3. WHEN the batch query returns successfully, THE Platform SHALL use the returned key-value map to populate all homepage dynamic content including hero headline, hero subheadline, urgency settings, expert info, contact WhatsApp, and image IDs
4. IF a setting key is missing from the batch result, THEN THE Platform SHALL use the same fallback values currently defined in individual `settingValue()` calls (e.g., urgency_deadline defaults to "2026-08-31", contact_whatsapp defaults to "919317623773", all other keys default to empty string)
5. IF the batch query fails due to a database error, THEN THE Platform SHALL propagate the error to the server-side rendering error boundary without silently rendering the page with missing content

---

### Requirement 14: Cloudflare-Compatible Cache Headers

**User Story:** As a developer, I want proper cache headers on static assets and ISR pages, so that Cloudflare caches content at the edge and reduces origin server load.

#### Acceptance Criteria

1. THE Platform SHALL set a `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=120` header on ISR-rendered public pages (tour detail pages, destination pages, blog post pages, and the homepage)
2. THE Platform SHALL set a `Cache-Control: public, max-age=31536000, immutable` header on static assets served from `/_next/static/`
3. THE Platform SHALL include a `CDN-Cache-Control: max-age=60` header on ISR-rendered public pages to instruct Cloudflare independently of browser cache behavior
4. THE Platform SHALL configure cache headers via the `next.config.mjs` headers function using additive route-specific entries that do not override or remove the existing security headers (Content-Security-Policy, X-Frame-Options, Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) applied to all routes
5. IF a page is served from the `/admin` path or the `/api` path, THEN THE Platform SHALL NOT apply public caching headers, ensuring those responses are not cached at the Cloudflare edge

---

### Requirement 15: Next.js Image Component Optimization

**User Story:** As a developer, I want all images to use the Next.js Image component with proper `sizes` attributes, so that browsers download appropriately sized images and Largest Contentful Paint improves.

#### Acceptance Criteria

1. THE Platform SHALL use the Next.js `<Image>` component (via the existing `ImageFrame` wrapper) for all content images on Public_Site pages, including hero backgrounds, destination cards, gallery images, blog cover images, package card images, and avatar/profile photos
2. THE `ImageFrame` component SHALL accept an optional `sizes` prop and pass it through to the underlying Next.js `<Image>` component, falling back to `(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw` when no `sizes` prop is provided
3. WHEN an image fills a 3-column grid cell (tour gallery, blog grid), THE Platform SHALL set `sizes` to `(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw`
4. WHEN an image fills a 2-column grid cell (package cards on medium viewports), THE Platform SHALL set `sizes` to `(max-width: 768px) 100vw, 50vw`
5. WHEN an image is a full-width hero or background (homepage hero, tour hero, destination hero, blog post hero), THE Platform SHALL set `sizes` to `100vw`
6. WHEN an image is a small fixed-size element (avatar photos, navigation thumbnails) with a rendered width of 64px or less, THE Platform SHALL set `sizes` to `64px`
7. THE Platform SHALL set `priority={true}` on the first hero image of each page (homepage hero, tour detail hero, destination hero, blog post cover hero) and SHALL NOT set `priority` on any other images on that page
8. IF an image is not marked with `priority`, THEN THE Platform SHALL set `loading="lazy"` on images positioned below the first viewport height (below-the-fold)

---

### Requirement 16: Social Sharing Buttons

**User Story:** As a visitor, I want to share interesting tours and blog posts with friends via social media, so that I can recommend EcoExplores content easily.

#### Acceptance Criteria

1. THE Platform SHALL display Social_Share_Buttons on every tour detail page and every blog post page
2. THE Social_Share_Buttons SHALL include share options for WhatsApp, Facebook, and a Copy Link action
3. WHEN a visitor clicks the WhatsApp share button, THE Platform SHALL open a new browser tab with a WhatsApp share URL pre-filled with the page title and URL
4. WHEN a visitor clicks the Facebook share button, THE Platform SHALL open a new browser tab with the Facebook share dialog with the page URL
5. WHEN a visitor clicks the Copy Link button, THE Platform SHALL copy the current page URL to the clipboard and display a confirmation message ("Link copied!") for 2 seconds
6. IF the clipboard API is unavailable, THEN THE Platform SHALL display a fallback message showing the URL as selectable text
7. THE Social_Share_Buttons SHALL be positioned below the tour hero section on tour pages and at the top of blog post content on blog pages

---

### Requirement 17: Newsletter Email Capture Component

**User Story:** As the marketing team, I want an email capture component offering a seasonal Himalayan guide, so that I can build an email list for nurturing leads.

#### Acceptance Criteria

1. THE Platform SHALL display a Newsletter_Capture component on the homepage (within or after the blog preview section) and on blog post pages
2. THE Newsletter_Capture SHALL include a headline referencing the Lead_Magnet ("Get our Seasonal Himalayan Guide"), a description of no more than 100 characters, and an email input field with a submit button
3. WHEN a visitor submits a valid email address, THE Platform SHALL store the email (maximum 320 characters) in a `newsletter_subscribers` table in Supabase with a `subscribed_at` timestamp and the page URL (maximum 2048 characters) where they subscribed
4. WHEN a visitor submits a valid email address, THE Platform SHALL replace the email input form with an inline success confirmation message that remains visible until the page is navigated away from
5. IF the email address is already in the `newsletter_subscribers` table, THEN THE Platform SHALL display the same success message without creating a duplicate record
6. IF the submitted value is not a valid email format (does not match the pattern of local-part@domain where domain contains at least one dot and a top-level domain of at least 2 characters), THEN THE Platform SHALL display an inline validation error message adjacent to the email input field without submitting to the database
7. IF the database is unreachable or the insert operation fails, THEN THE Platform SHALL display an inline error message indicating the subscription could not be completed and allow the visitor to retry submission
8. WHILE the subscription request is in progress, THE Platform SHALL disable the submit button and display a loading indicator to prevent duplicate submissions

---

### Requirement 18: Google Maps Embed on Contact Page

**User Story:** As a visitor, I want to see the business location on a map on the contact page, so that I can understand where EcoExplores is based and get directions.

#### Acceptance Criteria

1. THE Platform SHALL display a Google_Maps_Embed on the contact page showing the EcoExplores business location
2. THE Google_Maps_Embed SHALL use an iframe with the Google Maps Embed API (no API key required for basic embeds)
3. THE Google_Maps_Embed SHALL be responsive, filling the available width and maintaining a 16:9 aspect ratio on desktop and a 4:3 ratio on mobile
4. THE Platform SHALL update the Content-Security-Policy `frame-src` directive to allow `https://www.google.com/maps`
5. THE Google_Maps_Embed SHALL include a descriptive `title` attribute for accessibility (e.g., "EcoExplores office location on Google Maps")

---

### Requirement 19: Schema.org Offer Markup on Urgency Banners

**User Story:** As the SEO specialist, I want Offer schema markup on promotional/urgency banners, so that Google can display deal information in search results.

#### Acceptance Criteria

1. WHEN the urgency banner is enabled (`urgency_enabled` setting is "true") and displayed on the homepage, THE Platform SHALL include Offer_Schema Structured_Data as a JSON-LD script tag with `@context` set to `https://schema.org`
2. THE Offer_Schema SHALL include the offer name (from `urgency_headline` setting), the `validThrough` date (from `urgency_deadline` setting formatted as an ISO 8601 date string, e.g. "2026-08-31"), and the `seller` organization with `name` set to "EcoExplores"
3. THE Offer_Schema SHALL set `@type` to `Offer` with `availability` set to `https://schema.org/LimitedAvailability`
4. IF the urgency banner is disabled (`urgency_enabled` is not "true"), THEN THE Platform SHALL omit the Offer_Schema JSON-LD script tag entirely from the page output
5. IF the `urgency_deadline` setting value represents a date in the past relative to the server render time, THEN THE Platform SHALL omit the Offer_Schema entirely
6. IF the `urgency_headline` setting is empty or missing, THEN THE Platform SHALL omit the Offer_Schema entirely rather than outputting a schema with an empty `name` field
