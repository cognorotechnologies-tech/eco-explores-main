# Requirements Document

## Introduction

This specification covers the full revenue optimization strategy for EcoExplores, a Himalayan eco-tour booking platform built with Next.js 14 and Supabase. The feature addresses four priority areas: conversion rate optimization (social proof, pricing hints, sticky CTAs, contextual WhatsApp messages, trust signals), execution of the existing UI design overhaul spec, SEO content pages targeting high-intent search queries, and Razorpay payment integration for booking deposits. The goal is to convert more visitors into leads and reduce drop-off between interest and booking, while maintaining the current low-cost infrastructure (~₹70/month hosting).

## Glossary

- **PackageCard**: The React component (`components/PackageCard.tsx`) that renders a tour package preview card with image, metadata, pricing, and CTA.
- **Tour_Detail_Page**: The Next.js page at `/tours/[slug]` displaying full tour information, itinerary, gallery, and quote CTA.
- **QuoteWizard**: The 3-step form component (`components/QuoteWizard.tsx`) for collecting tour quote requests from visitors.
- **ExitIntentPopup**: The existing modal component (`components/ExitIntentPopup.tsx`) that detects mouse exit on desktop and shows a WhatsApp CTA.
- **WhatsAppFloat**: The floating WhatsApp button component (`components/WhatsAppFloat.tsx`) present on all public pages.
- **Sticky_CTA_Bar**: A fixed-position bar at the bottom of the viewport on Tour_Detail_Page that provides persistent access to the "Get Quote" action.
- **Social_Proof_Widget**: A UI element displaying real-time or near-real-time engagement signals (viewers, recent bookings) to create urgency.
- **Trust_Signal**: A text or icon element placed near forms and CTAs that communicates reliability (response time, security, no-spam promise).
- **SEO_Content_Page**: A statically generated page targeting specific long-tail search queries (destination guides, comparisons, best-time-to-visit, FAQs).
- **Razorpay**: The Indian payment gateway used for processing booking deposits with 2% transaction fee and no monthly cost.
- **Booking_Deposit**: A partial payment (₹2,000–₹5,000) that locks travel dates and converts a lead into a confirmed booking.
- **Deposit_Order**: A database record tracking a booking deposit including amount, Razorpay order ID, payment status, and associated quote.
- **Public_Site**: The customer-facing Next.js pages including homepage, destination pages, tour detail pages, blog, consultation, and contact pages.
- **Admin_Panel**: The authenticated admin interface at `/admin/*` providing content management and quote management.
- **PageShell**: The server component wrapping all public pages with navigation, footer, and WhatsApp float.
- **GA4**: Google Analytics 4, already integrated for event tracking.
- **ISR**: Incremental Static Regeneration, the Next.js strategy used for content pages.

## Requirements

### Requirement 1: Pricing Hints on Package Cards

**User Story:** As a site visitor browsing tours, I want to see starting prices on package cards, so that I can quickly assess affordability without clicking into each tour.

#### Acceptance Criteria

1. THE PackageCard SHALL display a "Starting from ₹X,XXX/person" price label in the card footer area.
2. WHEN the package `priceFrom` value is greater than zero, THE PackageCard SHALL format the price using Indian locale formatting with the ₹ symbol.
3. THE PackageCard SHALL display the price unit suffix from the package `pricePer` field (e.g., "/person", "/couple").
4. IF the package `priceFrom` value is zero or null, THEN THE PackageCard SHALL hide the price label and display "Get Quote for Pricing" text instead.

### Requirement 2: Sticky "Get Quote" Bar on Tour Pages

**User Story:** As a visitor reading a tour page, I want a persistent CTA visible at all times, so that I can request a quote the moment I decide without scrolling back up.

#### Acceptance Criteria

1. WHEN the visitor scrolls past the hero section on Tour_Detail_Page, THE Sticky_CTA_Bar SHALL appear fixed at the bottom of the viewport.
2. THE Sticky_CTA_Bar SHALL display the tour name, starting price, and a "Get Quote" button linking to `/quote?package={slug}`.
3. THE Sticky_CTA_Bar SHALL include a WhatsApp icon button that opens WhatsApp with a pre-filled message containing the tour name.
4. WHILE the visitor is within the hero section viewport, THE Sticky_CTA_Bar SHALL remain hidden to avoid redundancy with the hero CTA.
5. THE Sticky_CTA_Bar SHALL be responsive, stacking elements vertically on viewports below 640px.
6. THE Sticky_CTA_Bar SHALL not overlap with the WhatsAppFloat component by maintaining a minimum 80px clearance from the bottom-right corner.

### Requirement 3: Social Proof Elements

**User Story:** As a site visitor, I want to see that other people are viewing and booking tours, so that I feel confident the service is active and popular.

#### Acceptance Criteria

1. WHEN a visitor views a Tour_Detail_Page, THE Social_Proof_Widget SHALL display a "X people viewing this trip" indicator near the hero section.
2. THE Social_Proof_Widget SHALL display a "Y people booked this week" counter when the booking count for that package is greater than zero.
3. THE Social_Proof_Widget SHALL retrieve viewer count from a lightweight API endpoint that tracks active page sessions within the last 15 minutes.
4. THE Social_Proof_Widget SHALL update the viewer count every 30 seconds without a full page reload.
5. IF the viewer count is below 2, THEN THE Social_Proof_Widget SHALL hide the "people viewing" indicator to avoid showing low numbers.
6. THE Social_Proof_Widget SHALL use subtle animation (fade-in) when counts change to draw attention without being disruptive.
7. THE Public_Site SHALL track page view sessions using a lightweight mechanism that does not require user authentication or cookies beyond the session.

### Requirement 4: Exit-Intent Popup Enhancement with Discount Hook

**User Story:** As a visitor about to leave the site, I want to receive a compelling reason to stay or return, so that I reconsider my departure.

#### Acceptance Criteria

1. WHEN exit intent is detected on Tour_Detail_Page, THE ExitIntentPopup SHALL display a discount hook message offering a limited-time incentive (e.g., "Get ₹500 off your first booking").
2. THE ExitIntentPopup SHALL include a discount code that the visitor can copy or that is automatically applied when they proceed to the quote form.
3. THE ExitIntentPopup SHALL retain the existing WhatsApp CTA as a secondary action below the discount offer.
4. THE ExitIntentPopup SHALL track popup impressions and CTA clicks as GA4 events with event names `exit_popup_shown`, `exit_popup_discount_copied`, and `exit_popup_whatsapp_clicked`.
5. WHEN the visitor clicks the discount CTA, THE ExitIntentPopup SHALL redirect to the quote page with the discount code pre-applied as a URL parameter.
6. THE ExitIntentPopup SHALL display the discount offer only once per session, consistent with the existing session-based dismissal logic.

### Requirement 5: Contextual WhatsApp Messages

**User Story:** As a visitor interested in a specific tour, I want WhatsApp messages to include the tour context, so that the EcoExplores team knows exactly what I am asking about.

#### Acceptance Criteria

1. WHEN a WhatsApp CTA is placed on Tour_Detail_Page, THE Public_Site SHALL pre-fill the WhatsApp message with the tour name, destination, and duration.
2. WHEN a WhatsApp CTA is placed on a destination page, THE Public_Site SHALL pre-fill the message with the destination name and travel intent.
3. WHEN a WhatsApp CTA is placed near the QuoteWizard, THE Public_Site SHALL pre-fill the message with the selected destination and travel month from the form state.
4. THE WhatsApp message template SHALL follow the format: "Hi EcoExplores! I'm interested in [Tour/Destination]. [Context detail]. Can you help me plan?"
5. THE WhatsApp message SHALL be URL-encoded correctly for all special characters including the ₹ symbol and apostrophes.

### Requirement 6: Trust Signals Near Forms

**User Story:** As a visitor about to submit my contact details, I want reassurance that my information is safe and that I will get a timely response, so that I feel comfortable completing the form.

#### Acceptance Criteria

1. THE QuoteWizard SHALL display a trust signal below the submit button stating "We respond within 2 hours on WhatsApp".
2. THE ConsultationForm SHALL display a trust signal stating "100% free · No spam, ever · Response within 4 hours".
3. THE Trust_Signal SHALL include a small icon (shield or clock) alongside the text for visual reinforcement.
4. THE Trust_Signal SHALL use muted styling (small font, trail color) to be informative without competing with the primary CTA.
5. WHEN the Trust_Signal references response time, THE Public_Site SHALL use the same response time value configured in site settings to maintain consistency.

### Requirement 7: UI Design Overhaul Execution

**User Story:** As the product owner, I want the existing UI design overhaul spec to be executed, so that the visual polish improvements are delivered as part of the revenue optimization effort.

#### Acceptance Criteria

1. THE Public_Site SHALL implement all requirements defined in the `.kiro/specs/ui-design-overhaul/` specification including color palette refresh, typography refinement, component polish, fixed header, responsiveness, and performance optimizations.
2. THE Admin_Panel SHALL implement the sidebar visibility fix and media library direct upload as defined in the ui-design-overhaul specification.
3. WHEN the UI design overhaul tasks are complete, THE Public_Site SHALL pass visual regression checks confirming no unintended layout shifts on homepage, tour detail, and consultation pages.

### Requirement 8: SEO Destination Guide Pages

**User Story:** As a potential traveler searching for destination information, I want detailed guide pages for specific destinations and months, so that I find EcoExplores through organic search and trust their expertise.

#### Acceptance Criteria

1. THE Public_Site SHALL generate individual destination guide pages at the URL pattern `/guides/[destination]-in-[month]-[year]` (e.g., `/guides/manali-in-june-2026`).
2. WHEN a destination guide page is rendered, THE SEO_Content_Page SHALL include a structured H1 title matching the search query pattern (e.g., "Manali in June 2026: Complete Travel Guide").
3. THE SEO_Content_Page SHALL include sections for weather, road conditions, recommended itineraries, packing tips, and budget estimates.
4. THE SEO_Content_Page SHALL link to relevant EcoExplores tour packages for that destination using PackageCard components.
5. THE SEO_Content_Page SHALL include JSON-LD structured data using the Article schema type with author, datePublished, and dateModified fields.
6. THE SEO_Content_Page SHALL be generated using ISR with a revalidation period of 7 days.
7. THE Admin_Panel SHALL provide a content management interface for creating and editing destination guide content.

### Requirement 9: SEO Comparison Pages

**User Story:** As a traveler deciding between destinations, I want comparison pages that help me choose, so that I can make an informed decision and book through EcoExplores.

#### Acceptance Criteria

1. THE Public_Site SHALL generate comparison pages at the URL pattern `/compare/[destination-a]-vs-[destination-b]` (e.g., `/compare/manali-vs-kasol-for-couples`).
2. THE SEO_Content_Page SHALL present a structured comparison table covering categories: budget, difficulty, best season, highlights, and ideal traveler type.
3. THE SEO_Content_Page SHALL include a recommendation section with a clear CTA linking to the relevant tour packages for each destination.
4. THE SEO_Content_Page SHALL include JSON-LD structured data using the Article schema type.
5. THE SEO_Content_Page SHALL target long-tail keywords by including audience qualifiers in the URL and H1 (e.g., "for couples", "for families", "for adventure seekers").
6. THE Admin_Panel SHALL provide a content management interface for creating comparison page content with structured fields for each comparison category.

### Requirement 10: SEO Best-Time-to-Visit Pages

**User Story:** As a traveler planning a trip, I want to know the best time to visit each Himalayan region, so that I can plan my travel dates around optimal conditions.

#### Acceptance Criteria

1. THE Public_Site SHALL generate best-time-to-visit pages at the URL pattern `/guides/best-time-to-visit-[destination]` (e.g., `/guides/best-time-to-visit-spiti-valley`).
2. THE SEO_Content_Page SHALL include a month-by-month breakdown with weather data, crowd levels, road accessibility, and recommended activities.
3. THE SEO_Content_Page SHALL include a visual calendar or table showing optimal, acceptable, and avoid periods for each month.
4. THE SEO_Content_Page SHALL link to relevant seasonal tour packages using contextual CTAs.
5. THE SEO_Content_Page SHALL include FAQ schema markup targeting voice search queries (e.g., "What is the best month to visit Ladakh?").
6. THE SEO_Content_Page SHALL be generated using ISR with a revalidation period of 30 days.

### Requirement 11: SEO FAQ Pages

**User Story:** As a traveler with specific questions about Himalayan travel, I want FAQ pages that answer common queries, so that I find EcoExplores through voice search and featured snippets.

#### Acceptance Criteria

1. THE Public_Site SHALL generate FAQ pages at the URL pattern `/faq/[topic]` targeting voice search queries (e.g., `/faq/spiti-valley-road-conditions`, `/faq/ladakh-permits-2026`).
2. THE SEO_Content_Page SHALL structure answers using short, direct paragraphs optimized for featured snippet extraction.
3. THE SEO_Content_Page SHALL include FAQPage JSON-LD structured data with question-answer pairs.
4. THE SEO_Content_Page SHALL include contextual CTAs linking to relevant tour packages or the consultation page.
5. THE SEO_Content_Page SHALL group related questions with internal links to other FAQ pages for topic clustering.
6. THE Admin_Panel SHALL provide a content management interface for creating FAQ entries with question, answer, category, and related-links fields.

### Requirement 12: Razorpay Payment Integration — Deposit Flow

**User Story:** As a visitor who has decided to book, I want to pay a small deposit to lock my travel dates, so that I feel committed and the operator confirms my slot.

#### Acceptance Criteria

1. WHEN a quote has been approved by the admin, THE Public_Site SHALL display a "Lock Your Dates" payment button on the quote confirmation page or via a unique payment link.
2. THE Public_Site SHALL allow the visitor to pay a configurable deposit amount between ₹2,000 and ₹5,000 using Razorpay checkout.
3. WHEN the visitor initiates payment, THE Public_Site SHALL create a Razorpay order via a server-side API route with the deposit amount, quote ID, and customer details.
4. WHEN Razorpay returns a successful payment response, THE Public_Site SHALL verify the payment signature server-side using the Razorpay secret key.
5. WHEN payment verification succeeds, THE Public_Site SHALL create a Deposit_Order record in the database with status "paid", Razorpay payment ID, order ID, and timestamp.
6. WHEN payment verification succeeds, THE Public_Site SHALL update the associated quote status to "deposit_paid".
7. IF payment fails or is cancelled, THEN THE Public_Site SHALL display an error message and allow the visitor to retry payment.
8. THE Public_Site SHALL send a WhatsApp notification to the admin when a deposit payment is received, including the customer name, tour, and amount.

### Requirement 13: Razorpay Payment Integration — Security and Compliance

**User Story:** As the business owner, I want payment processing to be secure and compliant, so that customer financial data is protected and transactions are verifiable.

#### Acceptance Criteria

1. THE Public_Site SHALL store Razorpay API keys (key_id and key_secret) as environment variables, never in client-side code or version control.
2. THE Public_Site SHALL use Razorpay's standard checkout (client-side modal) to avoid handling raw card data on the server.
3. WHEN a payment webhook is received from Razorpay, THE Public_Site SHALL verify the webhook signature before processing the event.
4. THE Public_Site SHALL implement a `/api/payments/webhook` endpoint that handles `payment.captured` and `payment.failed` events from Razorpay.
5. THE Deposit_Order record SHALL store the Razorpay order_id, payment_id, signature, amount, currency, and status for audit purposes.
6. THE Admin_Panel SHALL display a payments section showing all deposit orders with status, amount, customer name, and associated quote.
7. IF a duplicate webhook event is received for the same payment_id, THEN THE Public_Site SHALL acknowledge the webhook without creating duplicate records (idempotent processing).

### Requirement 14: Razorpay Payment Integration — Admin Management

**User Story:** As an admin, I want to manage deposit payments and configure deposit amounts, so that I can track revenue and adjust pricing strategy.

#### Acceptance Criteria

1. THE Admin_Panel SHALL display a deposits dashboard showing total deposits collected, pending payments, and recent transactions.
2. THE Admin_Panel SHALL allow the admin to configure the default deposit amount within the ₹2,000–₹5,000 range via site settings.
3. THE Admin_Panel SHALL allow the admin to generate a unique payment link for a specific quote that can be shared via WhatsApp.
4. WHEN a deposit is received, THE Admin_Panel SHALL update the quote status and display a "Deposit Paid" badge on the quote in the quotes list.
5. THE Admin_Panel SHALL allow the admin to issue a refund by marking a deposit as "refunded" in the system (actual Razorpay refund initiated manually via Razorpay dashboard to minimize API complexity).

