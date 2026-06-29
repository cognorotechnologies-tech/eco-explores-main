# Implementation Plan: Revenue Conversion Engine

## Overview

This plan implements the Revenue Conversion Engine in incremental phases: database schema first, then shared utilities, CRO components, SEO content system, Razorpay payment flow, and admin interfaces. Each phase builds on the previous, ensuring no orphaned code. The project uses Next.js 14 App Router, Supabase, Tailwind CSS, Vitest, and fast-check.

## Tasks

- [ ] 1. Database schema and shared utilities
  - [ ] 1.1 Create Supabase migration for new tables (page_views_active, discount_codes, deposit_orders, seo_content_pages, faq_entries)
    - Create migration file at `supabase/migrations/` with all CREATE TABLE statements, indexes, and constraints from the design
    - Add ALTER TABLE for quote_requests (discount_code column, deposit_paid status)
    - Add new site_settings keys (deposit_amount_default, exit_popup_discount_code, social_proof_enabled, quote_response_time, consultation_response_time)
    - _Requirements: 3.7, 4.2, 8.7, 9.6, 10.5, 11.6, 12.5, 13.5, 14.2_

  - [ ] 1.2 Create WhatsApp message builder utility
    - Create `lib/whatsapp.ts` with `buildWhatsAppMessage(context: WhatsAppContext): string` function
    - Implement template: "Hi EcoExplores! I'm interested in [Tour/Destination]. [Context detail]. Can you help me plan?"
    - Handle all context types: tour (name, destination, duration), destination (name), quote-wizard (destination, month)
    - Ensure proper URL encoding for special characters (₹, apostrophes, ampersands, Unicode)
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ] 1.3 Create Indian locale price formatting utility
    - Create `lib/format-price.ts` with `formatPrice(priceFrom: number, pricePer: string): string` function
    - Use Indian locale formatting (₹ symbol, lakh/thousand grouping pattern XX,XX,XXX)
    - Return "Get Quote for Pricing" when priceFrom is 0 or null
    - _Requirements: 1.2, 1.4_

  - [ ] 1.4 Create deposit amount validation utility
    - Create `lib/payments.ts` with `validateDepositAmount(amount: number): { valid: boolean; error?: string }` function
    - Accept values in range [2000, 5000] inclusive, reject values outside with descriptive error
    - _Requirements: 12.2, 14.2_

  - [ ] 1.5 Create Razorpay signature verification utility
    - Add `verifyRazorpaySignature(orderId: string, paymentId: string, signature: string, secret: string): boolean` to `lib/payments.ts`
    - Compute HMAC-SHA256 of `order_id|payment_id` with secret key and compare to signature
    - _Requirements: 12.4, 13.3_

  - [ ] 1.6 Create payment link token generator utility
    - Add `generatePaymentToken(): string` to `lib/payments.ts`
    - Generate unique, URL-safe tokens for shareable payment links
    - _Requirements: 14.3_

  - [ ]* 1.7 Write property tests for price formatting (Property 1)
    - **Property 1: Indian Locale Price Formatting Round-Trip**
    - Test that for any positive integer, formatting and parsing back yields the original value
    - Verify formatted string contains ₹ symbol and uses XX,XX,XXX comma pattern
    - **Validates: Requirements 1.2**

  - [ ]* 1.8 Write property tests for WhatsApp message builder (Properties 2, 3)
    - **Property 2: WhatsApp Message Builder Contains Context**
    - Test that for any context type, message starts with "Hi EcoExplores!", contains all context fields, ends with "Can you help me plan?"
    - **Property 3: WhatsApp URL Encoding Correctness**
    - Test that URL-encoding and decoding any message with special characters produces the original string
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5**

  - [ ]* 1.9 Write property tests for deposit validation and signature verification (Properties 10, 11)
    - **Property 10: Deposit Amount Range Validation**
    - Test that values in [2000, 5000] are accepted and values outside are rejected with error message
    - **Property 11: Razorpay Signature Verification**
    - Test that HMAC-SHA256 of `order_id|payment_id` with secret produces expected signature; mismatched signatures are rejected
    - **Validates: Requirements 12.2, 12.4, 13.3, 14.2**

  - [ ]* 1.10 Write property tests for payment link token (Property 13)
    - **Property 13: Payment Link Token Uniqueness**
    - Test that any sequence of token generation calls produces unique, URL-safe strings
    - **Validates: Requirements 14.3**

- [ ] 2. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 3. Conversion Rate Optimization components
  - [ ] 3.1 Enhance PackageCard with conditional price display
    - Modify `components/PackageCard.tsx` to use `formatPrice` utility
    - Show "Starting from ₹X,XXX/person" when priceFrom > 0
    - Show "Get Quote for Pricing" when priceFrom is 0 or null
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 3.2 Create StickyCTABar component
    - Create `components/StickyCTABar.tsx` with IntersectionObserver for hero section visibility
    - Fixed bottom positioning with z-40, 80px clearance from bottom-right for WhatsAppFloat
    - Display tour name, formatted price, "Get Quote" button linking to `/quote?package={slug}`
    - Include WhatsApp icon button using `buildWhatsAppMessage` with tour context
    - Responsive: horizontal on ≥640px, stacked on <640px
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [ ] 3.3 Integrate StickyCTABar into Tour Detail Page
    - Modify `app/tours/[slug]/page.tsx` to include StickyCTABar with tour data props
    - Ensure hero section has a ref/id for IntersectionObserver targeting
    - _Requirements: 2.1, 2.4_

  - [ ]* 3.4 Write property test for StickyCTABar content (Property 5)
    - **Property 5: StickyCTABar Content Correctness**
    - Test that for any tour package, the bar renders tour name, formatted price, and correct href `/quote?package={slug}`
    - **Validates: Requirements 2.2**

  - [ ] 3.5 Create SocialProofWidget component
    - Create `components/SocialProofWidget.tsx` as a client component
    - Poll `/api/social-proof/viewers?slug={slug}` every 30 seconds
    - Display "X people viewing this trip" when count ≥ 2, hide when < 2
    - Display "Y people booked this week" when weeklyBookings > 0
    - Fade-in animation on count changes
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6_

  - [ ] 3.6 Create social proof API route
    - Create `app/api/social-proof/viewers/route.ts`
    - GET: Count active viewers from page_views_active where slug matches and last_seen > NOW() - 15 minutes
    - POST: Upsert session into page_views_active (slug, session_id, last_seen)
    - _Requirements: 3.3, 3.7_

  - [ ] 3.7 Integrate SocialProofWidget into Tour Detail Page
    - Add SocialProofWidget to `app/tours/[slug]/page.tsx` near the hero section
    - Pass packageSlug and weeklyBookings (server-fetched) as props
    - Add session tracking POST call on page mount
    - _Requirements: 3.1, 3.2_

  - [ ] 3.8 Enhance ExitIntentPopup with discount hook
    - Modify `components/ExitIntentPopup.tsx` to accept discount props (discountCode, discountAmount, discountLabel)
    - Add discount offer section above existing WhatsApp CTA
    - Add copy-to-clipboard for discount code
    - Redirect discount CTA to `/quote?package={slug}&discount={code}`
    - Fire GA4 events: exit_popup_shown, exit_popup_discount_copied, exit_popup_whatsapp_clicked
    - Maintain existing session-based one-time display logic
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 3.9 Write property test for discount code propagation (Property 4)
    - **Property 4: Discount Code Propagation to Quote URL**
    - Test that for any valid discount code and tour slug, the CTA produces `/quote?package={slug}&discount={code}` with correct URL encoding
    - **Validates: Requirements 4.2, 4.5**

  - [ ] 3.10 Update WhatsAppFloat and CTAs with contextual messages
    - Modify `components/WhatsAppFloat.tsx` to accept page context and use `buildWhatsAppMessage`
    - Update Tour Detail Page WhatsApp links to include tour name, destination, duration
    - Update destination page WhatsApp links to include destination name
    - Update QuoteWizard WhatsApp link to include selected destination and travel month from form state
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ] 3.11 Create TrustSignal component and integrate
    - Create `components/TrustSignal.tsx` with variants: 'quote' and 'consultation'
    - Fetch response time from site_settings for consistency
    - Quote variant: shield icon + "We respond within 2 hours on WhatsApp"
    - Consultation variant: clock icon + "100% free · No spam, ever · Response within 4 hours"
    - Muted styling (small font, trail color)
    - Integrate below QuoteWizard submit button and ConsultationForm submit button
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 3.12 Write property test for TrustSignal (Property 6)
    - **Property 6: Trust Signal Uses Configured Response Time**
    - Test that for any response time string from settings, the TrustSignal renders that exact string in output
    - **Validates: Requirements 6.5**

- [ ] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. SEO content pages system
  - [ ] 5.1 Create SEO content page shared layout and JSON-LD utilities
    - Create `components/seo/SEOContentLayout.tsx` shared layout with title, content, related packages, and JSON-LD injection
    - Create `lib/seo-jsonld.ts` with generators for Article schema (author, datePublished, dateModified) and FAQPage schema (mainEntity with Question/Answer pairs)
    - _Requirements: 8.5, 9.4, 10.5, 11.3_

  - [ ]* 5.2 Write property tests for SEO JSON-LD generation (Properties 8, 9)
    - **Property 8: SEO Article JSON-LD Generation**
    - Test that for any SEO content page, JSON-LD contains @type "Article", non-empty author, valid ISO 8601 datePublished and dateModified
    - **Property 9: SEO FAQPage JSON-LD Generation**
    - Test that for any non-empty FAQ list, JSON-LD contains @type "FAQPage" with mainEntity array of Question/Answer pairs
    - **Validates: Requirements 8.5, 9.4, 10.5, 11.3**

  - [ ] 5.3 Create destination guide page route
    - Create `app/guides/[slug]/page.tsx` for destination guides (e.g., `/guides/manali-in-june-2026`)
    - Fetch content from seo_content_pages table where page_type = 'destination_guide'
    - Render sections: weather, road conditions, itineraries, packing tips, budget estimates
    - Include related PackageCard components
    - Inject Article JSON-LD structured data
    - Configure ISR with 7-day revalidation
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [ ] 5.4 Create best-time-to-visit page route
    - Create `app/guides/best-time-to-visit-[dest]/page.tsx` (reuse guides route with slug pattern matching)
    - Fetch from seo_content_pages where page_type = 'best_time_to_visit'
    - Render month-by-month breakdown with weather, crowd levels, road accessibility, activities
    - Include visual calendar/table showing optimal/acceptable/avoid ratings per month
    - Link to seasonal tour packages with contextual CTAs
    - Include FAQ schema markup for voice search queries
    - Configure ISR with 30-day revalidation
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

  - [ ] 5.5 Create comparison page route
    - Create `app/compare/[slug]/page.tsx` for comparison pages (e.g., `/compare/manali-vs-kasol-for-couples`)
    - Fetch from seo_content_pages where page_type = 'comparison'
    - Render structured comparison table: budget, difficulty, best season, highlights, ideal traveler type
    - Include recommendation section with CTAs to relevant tour packages
    - Include audience qualifiers in URL and H1 (e.g., "for couples", "for families")
    - Inject Article JSON-LD structured data
    - Configure ISR with 7-day revalidation
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ] 5.6 Create FAQ page route
    - Create `app/faq/[topic]/page.tsx` for FAQ pages
    - Fetch from faq_entries table by slug
    - Render short, direct paragraphs optimized for featured snippets
    - Include contextual CTAs to tour packages or consultation page
    - Group related questions with internal links to other FAQ pages
    - Inject FAQPage JSON-LD structured data
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [ ]* 5.7 Write property test for SEO page title patterns (Property 7)
    - **Property 7: SEO Page Title Pattern Matching**
    - Test that for any destination guide (destination, month, year), title follows "{Destination} in {Month} {Year}: Complete Travel Guide"
    - Test that for any comparison page (A, B, audience), title follows "{A} vs {B} for {Audience}"
    - Verify URL slug contains the same key terms
    - **Validates: Requirements 8.2, 9.5**

- [ ] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Razorpay payment integration
  - [ ] 7.1 Create payment API routes (create-order, verify, webhook)
    - Create `app/api/payments/create-order/route.ts`: validate deposit amount, create Razorpay order via API, store deposit_order with status 'created'
    - Create `app/api/payments/verify/route.ts`: verify Razorpay signature using utility, update deposit_order to 'paid', update quote status to 'deposit_paid'
    - Create `app/api/payments/webhook/route.ts`: verify webhook signature from X-Razorpay-Signature header, handle payment.captured and payment.failed events, implement idempotent processing (skip if payment_id already exists)
    - Store Razorpay keys as environment variables (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET)
    - _Requirements: 12.3, 12.4, 12.5, 12.6, 12.7, 13.1, 13.2, 13.3, 13.4, 13.7_

  - [ ]* 7.2 Write property test for webhook idempotency (Property 12)
    - **Property 12: Webhook Idempotency**
    - Test that processing the same webhook event N times results in exactly one deposit_order record for that payment_id, all returning HTTP 200
    - **Validates: Requirements 13.7**

  - [ ]* 7.3 Write property test for deposit order field completeness (Property 14)
    - **Property 14: Deposit Order Field Completeness**
    - Test that for any successful payment, the created deposit_order contains all six audit fields: razorpay_order_id, razorpay_payment_id, razorpay_signature, amount, currency, status="paid"
    - **Validates: Requirements 13.5**

  - [ ] 7.4 Create payment page component
    - Create `app/pay/[token]/page.tsx` for shareable payment links
    - Fetch deposit_order by payment_link_token, display quote details and deposit amount
    - Integrate Razorpay standard checkout modal (client-side)
    - Handle success (show confirmation), failure (show error with retry), and cancellation states
    - Send WhatsApp notification to admin on successful payment
    - _Requirements: 12.1, 12.2, 12.7, 12.8, 13.2_

  - [ ] 7.5 Wire payment flow into quote confirmation
    - Add "Lock Your Dates" button on quote confirmation page when quote is approved
    - Connect button to create-order API and launch Razorpay checkout
    - Update quote status display to show "Deposit Paid" badge after successful payment
    - _Requirements: 12.1, 12.6_

- [ ] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Admin panel extensions
  - [ ] 9.1 Create admin SEO content management page
    - Create `app/admin/seo-content/page.tsx` with list view of all SEO content pages
    - Create `app/admin/seo-content/new/page.tsx` with form for creating destination guides, comparisons, and best-time-to-visit pages
    - Create `app/admin/seo-content/[id]/page.tsx` for editing existing content
    - Include structured fields matching each page type's content interface
    - Support publish/unpublish toggle
    - _Requirements: 8.7, 9.6_

  - [ ] 9.2 Create admin FAQ management page
    - Create `app/admin/faq/page.tsx` with list view of all FAQ entries grouped by category
    - Create `app/admin/faq/new/page.tsx` with form for question, answer, category, related-links, sort order
    - Create `app/admin/faq/[id]/page.tsx` for editing existing FAQ entries
    - Support publish/unpublish toggle and sort order management
    - _Requirements: 11.6_

  - [ ] 9.3 Create admin deposits dashboard
    - Create `app/admin/deposits/page.tsx` showing total deposits collected, pending payments, and recent transactions
    - Display deposit orders with status, amount, customer name, associated quote link
    - Add deposit amount configuration in site settings (min ₹2,000, max ₹5,000)
    - Add "Generate Payment Link" button that creates a unique token and displays shareable URL
    - Add "Mark as Refunded" action for individual deposits
    - Show "Deposit Paid" badge on quotes list for quotes with paid deposits
    - _Requirements: 13.6, 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ] 10. Integration and wiring
  - [ ] 10.1 Update sitemap.ts to include new SEO pages
    - Modify `app/sitemap.ts` to dynamically include all published destination guides, comparison pages, best-time-to-visit pages, and FAQ pages
    - _Requirements: 8.1, 9.1, 10.1, 11.1_

  - [ ] 10.2 Add environment variables documentation
    - Update `.env.example` with RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET entries
    - _Requirements: 13.1_

  - [ ] 10.3 Wire discount code into QuoteWizard
    - Modify `components/QuoteWizard.tsx` to read `discount` URL parameter and pre-apply it
    - Store discount_code in quote_requests when submitting
    - Show applied discount badge in the form
    - _Requirements: 4.2, 4.5_

- [ ] 11. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document (14 properties total)
- Unit tests validate specific examples and edge cases
- The UI Design Overhaul (Requirement 7) is handled by its own spec at `.kiro/specs/ui-design-overhaul/` and is not duplicated here
- Razorpay keys must never be exposed client-side; only the key_id (public) is sent to the client for checkout initialization
- All SEO pages use ISR — no build-time generation needed

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6"] },
    { "id": 1, "tasks": ["1.7", "1.8", "1.9", "1.10", "3.1", "3.2", "3.5", "3.6", "3.11"] },
    { "id": 2, "tasks": ["3.3", "3.4", "3.7", "3.8", "3.10", "3.12", "5.1"] },
    { "id": 3, "tasks": ["3.9", "5.2", "5.3", "5.4", "5.5", "5.6", "7.1"] },
    { "id": 4, "tasks": ["5.7", "7.2", "7.3", "7.4", "10.1", "10.2"] },
    { "id": 5, "tasks": ["7.5", "9.1", "9.2", "9.3", "10.3"] }
  ]
}
```
