# Design Document: Revenue Conversion Engine

## Overview

The Revenue Conversion Engine transforms EcoExplores from a passive content site into an active conversion funnel. It addresses four strategic areas:

1. **Conversion Rate Optimization (CRO)** — Pricing hints, sticky CTAs, social proof, exit-intent discount hooks, contextual WhatsApp messages, and trust signals that reduce friction between interest and action.
2. **UI Design Overhaul** — Execution of the existing `ui-design-overhaul` spec for visual polish.
3. **SEO Content Pages** — Destination guides, comparison pages, best-time-to-visit pages, and FAQ pages targeting high-intent long-tail search queries.
4. **Razorpay Payment Integration** — A deposit flow that converts leads into confirmed bookings with minimal friction.

The design preserves the existing low-cost infrastructure (~₹70/month) by using Supabase for all new data storage, ISR for SEO pages, and Razorpay's standard checkout (no PCI compliance burden).

## Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        PC[PackageCard + Price Hint]
        SCB[StickyCTABar]
        SPW[SocialProofWidget]
        EIP[ExitIntentPopup + Discount]
        WAF[WhatsAppFloat + Context]
        TS[TrustSignals]
        RPay[Razorpay Checkout Modal]
    end

    subgraph "Next.js App Router"
        TP["/tours/[slug]"]
        QP["/quote"]
        GP["/guides/[slug]"]
        CP["/compare/[slug]"]
        BT["/guides/best-time-to-visit-[dest]"]
        FQ["/faq/[topic]"]
        PAY["/pay/[token]"]
        API_V["/api/social-proof/viewers"]
        API_PO["/api/payments/create-order"]
        API_PW["/api/payments/webhook"]
        API_PV["/api/payments/verify"]
    end

    subgraph "Supabase (Postgres)"
        TBL_PKG[tour_packages + priceFrom]
        TBL_PV[page_views_active]
        TBL_DC[discount_codes]
        TBL_DO[deposit_orders]
        TBL_SEO[seo_content_pages]
        TBL_FAQ[faq_entries]
        TBL_SS[site_settings]
    end

    subgraph "External"
        RZ[Razorpay API]
        WA[WhatsApp wa.me]
        GA[GA4 / Plausible]
    end

    PC --> TBL_PKG
    SCB --> TP
    SPW --> API_V
    API_V --> TBL_PV
    EIP --> TBL_DC
    WAF --> WA
    TS --> TBL_SS
    RPay --> RZ
    API_PO --> RZ
    API_PW --> RZ
    API_PV --> RZ
    API_PO --> TBL_DO
    API_PW --> TBL_DO
    GP --> TBL_SEO
    CP --> TBL_SEO
    BT --> TBL_SEO
    FQ --> TBL_FAQ
    PAY --> API_PO
```

### Key Architectural Decisions

| Decision | Rationale |
|----------|-----------|
| Lightweight session tracking via `page_views_active` table with TTL | Avoids WebSocket complexity; 30s polling is sufficient for social proof numbers |
| Razorpay Standard Checkout (client modal) | No PCI compliance needed; Razorpay handles card data |
| ISR for SEO pages (7–30 day revalidation) | Matches content update frequency; no build-time generation needed |
| Discount codes stored in DB, not hardcoded | Admin can rotate codes without deploys |
| WhatsApp message templates built client-side | No server round-trip needed; context available in component props |

## Components and Interfaces

### 1. PackageCard Price Enhancement

The existing `PackageCard` component already displays pricing in its footer. The current implementation shows `₹{pkg.priceFrom.toLocaleString('en-IN')}/{pkg.pricePer}` unconditionally. The enhancement adds conditional rendering for zero/null prices.

```typescript
// Enhancement to existing PackageCard footer
interface PriceHintProps {
  priceFrom: number;
  pricePer: string;
}

// When priceFrom > 0: "Starting from ₹X,XXX/person"
// When priceFrom === 0 or null: "Get Quote for Pricing"
```

### 2. StickyCTABar Component

```typescript
interface StickyCTABarProps {
  tourName: string;
  tourSlug: string;
  priceFrom: number;
  pricePer: string;
  whatsappNumber: string;
  destination: string;
}

// Behavior:
// - Hidden when hero section is in viewport (IntersectionObserver)
// - Fixed bottom with z-40 (below modals z-50, above content)
// - 80px clearance from bottom-right for WhatsAppFloat
// - Responsive: horizontal on ≥640px, stacked on <640px
```

### 3. SocialProofWidget Component

```typescript
interface SocialProofWidgetProps {
  packageSlug: string;
  weeklyBookings: number; // Server-rendered from DB
}

// Client-side state:
// - viewerCount: number (polled every 30s from /api/social-proof/viewers)
// - Hides "X viewing" when count < 2
// - Fade animation on count changes
```

**API Endpoint: `/api/social-proof/viewers`**

```typescript
// GET /api/social-proof/viewers?slug={slug}
// Returns: { viewers: number }
// Logic: COUNT(*) from page_views_active WHERE slug = ? AND last_seen > NOW() - 15min

// POST /api/social-proof/viewers
// Body: { slug: string, sessionId: string }
// Logic: UPSERT into page_views_active (slug, session_id, last_seen)
```

### 4. ExitIntentPopup Enhancement

Extends the existing component with a discount hook:

```typescript
interface ExitIntentPopupProps {
  tourName: string;
  whatsappNumber: string;
  discountCode?: string;      // NEW: from site_settings or discount_codes table
  discountAmount?: number;    // NEW: e.g., 500
  discountLabel?: string;     // NEW: e.g., "₹500 off your first booking"
}

// New GA4 events: exit_popup_shown, exit_popup_discount_copied, exit_popup_whatsapp_clicked
// Discount CTA redirects to /quote?package={slug}&discount={code}
```

### 5. Contextual WhatsApp Message Builder

```typescript
// Utility function used by WhatsAppFloat, StickyCTABar, and ExitIntentPopup
function buildWhatsAppMessage(context: WhatsAppContext): string;

interface WhatsAppContext {
  type: 'tour' | 'destination' | 'quote-wizard';
  tourName?: string;
  destination?: string;
  duration?: number;
  travelMonth?: string;
}

// Template: "Hi EcoExplores! I'm interested in [Tour/Destination]. [Context]. Can you help me plan?"
```

### 6. TrustSignal Component

```typescript
interface TrustSignalProps {
  variant: 'quote' | 'consultation';
  responseTime?: string; // From site_settings for consistency
}

// Renders: icon + muted text
// quote: "We respond within 2 hours on WhatsApp" (shield icon)
// consultation: "100% free · No spam, ever · Response within 4 hours" (clock icon)
```

### 7. SEO Content Page Components

```typescript
// Shared layout for all SEO content pages
interface SEOContentPageProps {
  title: string;
  content: SEOPageContent;
  relatedPackages: TourPackage[];
  jsonLd: object;
}

// Destination Guide specific
interface DestinationGuideContent {
  destination: string;
  month: string;
  year: number;
  weather: string;
  roadConditions: string;
  itineraries: string;
  packingTips: string;
  budgetEstimates: string;
}

// Comparison Page specific
interface ComparisonContent {
  destinationA: string;
  destinationB: string;
  audience: string; // "couples", "families", "adventure-seekers"
  categories: ComparisonCategory[];
  recommendation: string;
}

interface ComparisonCategory {
  name: string; // budget, difficulty, best_season, highlights, ideal_traveler
  valueA: string;
  valueB: string;
}

// Best-Time-to-Visit specific
interface BestTimeContent {
  destination: string;
  months: MonthBreakdown[];
}

interface MonthBreakdown {
  month: string;
  weather: string;
  crowdLevel: 'low' | 'moderate' | 'high';
  roadAccess: 'open' | 'partial' | 'closed';
  activities: string[];
  rating: 'optimal' | 'acceptable' | 'avoid';
}

// FAQ specific
interface FAQEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
  relatedLinks: { label: string; href: string }[];
  slug: string;
}
```

### 8. Razorpay Payment Components

```typescript
// Payment page component
interface PaymentPageProps {
  token: string; // Unique payment link token
  quote: QuoteRequest;
  depositAmount: number;
}

// API: Create Order
// POST /api/payments/create-order
interface CreateOrderRequest {
  quoteId: string;
  amount: number; // in paise (₹2000 = 200000)
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
}

interface CreateOrderResponse {
  orderId: string; // Razorpay order_id
  amount: number;
  currency: 'INR';
  keyId: string; // Public key for client
}

// API: Verify Payment
// POST /api/payments/verify
interface VerifyPaymentRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  quoteId: string;
}

// API: Webhook
// POST /api/payments/webhook
// Handles: payment.captured, payment.failed
// Verifies webhook signature using X-Razorpay-Signature header
```

## Data Models

### New Tables

```sql
-- Active page viewers for social proof (TTL-based)
CREATE TABLE page_views_active (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL,
  session_id TEXT NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(slug, session_id)
);

-- Index for efficient viewer count queries
CREATE INDEX idx_page_views_active_slug_time ON page_views_active (slug, last_seen);

-- Periodic cleanup: DELETE FROM page_views_active WHERE last_seen < NOW() - INTERVAL '30 minutes'
-- (Run via Supabase pg_cron or application-level cleanup)

-- Discount codes for exit-intent and promotions
CREATE TABLE discount_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('fixed', 'percentage')),
  discount_value NUMERIC NOT NULL,
  min_order_amount NUMERIC DEFAULT 0,
  max_uses INTEGER,
  current_uses INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  valid_from TIMESTAMPTZ DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deposit orders for Razorpay payments
CREATE TABLE deposit_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quote_id UUID NOT NULL REFERENCES quote_requests(id),
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT,
  razorpay_signature TEXT,
  amount INTEGER NOT NULL, -- in paise
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT NOT NULL,
  payment_link_token TEXT UNIQUE, -- for shareable payment links
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_deposit_orders_quote ON deposit_orders (quote_id);
CREATE INDEX idx_deposit_orders_status ON deposit_orders (status);
CREATE INDEX idx_deposit_orders_token ON deposit_orders (payment_link_token);

-- SEO content pages (destination guides, comparisons, best-time-to-visit)
CREATE TABLE seo_content_pages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  page_type TEXT NOT NULL CHECK (page_type IN ('destination_guide', 'comparison', 'best_time_to_visit')),
  title TEXT NOT NULL,
  meta_description TEXT,
  content JSONB NOT NULL, -- Structured content matching the TypeScript interfaces
  related_package_ids UUID[] DEFAULT '{}',
  is_published BOOLEAN DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_seo_content_slug ON seo_content_pages (slug);
CREATE INDEX idx_seo_content_type ON seo_content_pages (page_type, is_published);

-- FAQ entries
CREATE TABLE faq_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL,
  related_links JSONB DEFAULT '[]',
  sort_order INTEGER DEFAULT 0,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_faq_entries_category ON faq_entries (category, is_published);
CREATE INDEX idx_faq_entries_slug ON faq_entries (slug);
```

### Modified Tables

```sql
-- Add deposit_paid status to quote_requests
ALTER TABLE quote_requests
  ALTER COLUMN status TYPE TEXT;
-- Update CHECK constraint to include 'deposit_paid'
-- New valid statuses: 'new', 'contacted', 'quoted', 'confirmed', 'cancelled', 'deposit_paid'

-- Add discount_code field to quote_requests
ALTER TABLE quote_requests
  ADD COLUMN discount_code TEXT;
```

### New Site Settings Keys

| Key | Type | Default | Purpose |
|-----|------|---------|---------|
| `deposit_amount_default` | number | `2000` | Default deposit in ₹ |
| `deposit_amount_min` | number | `2000` | Minimum configurable deposit |
| `deposit_amount_max` | number | `5000` | Maximum configurable deposit |
| `exit_popup_discount_code` | text | `WELCOME500` | Active discount code for exit popup |
| `exit_popup_discount_enabled` | boolean | `true` | Toggle discount in exit popup |
| `social_proof_enabled` | boolean | `true` | Toggle social proof widgets |
| `quote_response_time` | text | `2 hours` | Response time shown in trust signals |
| `consultation_response_time` | text | `4 hours` | Response time for consultation trust signal |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Indian Locale Price Formatting Round-Trip

*For any* positive integer price value, formatting it with Indian locale (₹ symbol, lakh/thousand grouping) and then parsing the numeric portion back should yield the original value. The formatted string must contain the ₹ symbol and use the XX,XX,XXX comma pattern.

**Validates: Requirements 1.2**

### Property 2: WhatsApp Message Builder Contains Context

*For any* WhatsApp context (tour with name/destination/duration, destination page with destination name, or quote-wizard with destination/month), the built message shall start with "Hi EcoExplores!", contain all provided context fields, and end with "Can you help me plan?"

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 2.3**

### Property 3: WhatsApp URL Encoding Correctness

*For any* message string containing special characters (₹, apostrophes, ampersands, Unicode), URL-encoding the message and then decoding it shall produce the original string. The encoded output shall not contain unescaped characters that would break a `wa.me` URL.

**Validates: Requirements 5.5**

### Property 4: Discount Code Propagation to Quote URL

*For any* valid discount code string and tour slug, the exit-intent CTA shall produce a URL of the form `/quote?package={slug}&discount={code}` where both parameters are correctly URL-encoded and the code value round-trips through encoding/decoding.

**Validates: Requirements 4.2, 4.5**

### Property 5: StickyCTABar Content Correctness

*For any* tour package (with name, slug, priceFrom, pricePer), the StickyCTABar shall render the tour name, the formatted price, and a "Get Quote" link whose href equals `/quote?package={slug}`.

**Validates: Requirements 2.2**

### Property 6: Trust Signal Uses Configured Response Time

*For any* response time string retrieved from site settings, the TrustSignal component shall render that exact string in its output text, ensuring consistency between the configured value and the displayed value.

**Validates: Requirements 6.5**

### Property 7: SEO Page Title Pattern Matching

*For any* destination guide (destination, month, year) or comparison page (destinationA, destinationB, audience), the generated H1 title shall follow the defined pattern — e.g., "{Destination} in {Month} {Year}: Complete Travel Guide" or "{A} vs {B} for {Audience}" — and the URL slug shall contain the same key terms.

**Validates: Requirements 8.2, 9.5**

### Property 8: SEO Article JSON-LD Generation

*For any* SEO content page (destination guide or comparison), the generated JSON-LD shall contain `@type: "Article"`, a non-empty `author` field, a valid ISO 8601 `datePublished`, and a valid ISO 8601 `dateModified`.

**Validates: Requirements 8.5, 9.4**

### Property 9: SEO FAQPage JSON-LD Generation

*For any* non-empty list of FAQ entries (question/answer pairs), the generated JSON-LD shall contain `@type: "FAQPage"` with a `mainEntity` array where each element has `@type: "Question"`, a `name` matching the question text, and an `acceptedAnswer` with `@type: "Answer"` containing the answer text.

**Validates: Requirements 10.5, 11.3**

### Property 10: Deposit Amount Range Validation

*For any* numeric deposit amount, the validation function shall accept values in the range [2000, 5000] (inclusive) and reject values outside this range. Rejected values shall produce a descriptive error message.

**Validates: Requirements 12.2, 14.2**

### Property 11: Razorpay Signature Verification

*For any* tuple of (order_id, payment_id, secret_key), computing HMAC-SHA256 of `order_id|payment_id` with the secret key shall produce the expected signature. The verification function shall accept matching signatures and reject any signature where even one byte differs.

**Validates: Requirements 12.4, 13.3**

### Property 12: Webhook Idempotency

*For any* valid Razorpay webhook event, processing it N times (where N ≥ 1) shall result in exactly one deposit_order record for that payment_id, and all N responses shall return HTTP 200.

**Validates: Requirements 13.7**

### Property 13: Payment Link Token Uniqueness

*For any* sequence of payment link generation calls, all produced tokens shall be unique (no two tokens are equal). Each token shall be a valid URL-safe string.

**Validates: Requirements 14.3**

### Property 14: Deposit Order Field Completeness

*For any* successful payment (with valid order_id, payment_id, signature, amount, currency), the created deposit_order record shall contain all six required audit fields: razorpay_order_id, razorpay_payment_id, razorpay_signature, amount, currency, and status="paid".

**Validates: Requirements 13.5**

## Error Handling

### Payment Errors

| Scenario | Handling |
|----------|----------|
| Razorpay order creation fails | Return 500 with generic error; log details server-side; client shows retry button |
| Payment cancelled by user | Razorpay modal closes; show "Payment cancelled" toast; allow retry |
| Payment fails (insufficient funds, etc.) | Razorpay modal shows error; client shows failure state with retry option |
| Signature verification fails | Return 400; do NOT create deposit record; log for security audit |
| Duplicate webhook received | Return 200 OK; skip processing; log as info |
| Webhook signature invalid | Return 401; do NOT process; log as security warning |

### Social Proof Errors

| Scenario | Handling |
|----------|----------|
| Viewer count API fails | Widget hides gracefully (no error shown to user) |
| Session tracking fails | Silently skip; social proof shows slightly lower numbers |
| API returns unexpected data | Default to hiding the widget |

### SEO Content Errors

| Scenario | Handling |
|----------|----------|
| Content page not found in DB | Return Next.js `notFound()` → 404 page |
| JSON-LD generation fails | Omit structured data; page still renders normally |
| Related packages query fails | Render page without package cards section |

### Form/CTA Errors

| Scenario | Handling |
|----------|----------|
| Discount code invalid/expired | Show inline message "Code expired"; allow form submission without discount |
| WhatsApp number not configured | Hide WhatsApp CTAs entirely (existing pattern) |
| Trust signal setting missing | Fall back to hardcoded default response times |

## Testing Strategy

### Unit Tests (Example-Based)

Focus on specific scenarios and edge cases:

- PackageCard renders "Get Quote for Pricing" when priceFrom is 0 or null
- StickyCTABar visibility toggles based on scroll position
- SocialProofWidget hides when viewer count < 2
- ExitIntentPopup fires correct GA4 event names
- ExitIntentPopup shows only once per session
- Payment page shows error state on failed payment
- Admin deposit dashboard shows correct aggregates

### Property-Based Tests

Using **fast-check** (already compatible with the project's Vitest setup):

- Minimum 100 iterations per property test
- Each test tagged with: `Feature: revenue-conversion-engine, Property {N}: {title}`
- Properties 1–14 as defined in the Correctness Properties section above

**Test file structure:**
```
__tests__/
  revenue-conversion/
    price-formatting.property.test.ts      (Property 1)
    whatsapp-message.property.test.ts      (Properties 2, 3)
    discount-propagation.property.test.ts  (Property 4)
    sticky-cta.property.test.ts            (Property 5)
    trust-signal.property.test.ts          (Property 6)
    seo-title.property.test.ts             (Property 7)
    seo-jsonld.property.test.ts            (Properties 8, 9)
    deposit-validation.property.test.ts    (Property 10)
    razorpay-signature.property.test.ts    (Property 11)
    webhook-idempotency.property.test.ts   (Property 12)
    payment-link.property.test.ts          (Properties 13, 14)
```

### Integration Tests

- Razorpay order creation with mocked Razorpay API
- Webhook endpoint processing for `payment.captured` and `payment.failed`
- Social proof viewer count API with time-based filtering
- SEO page rendering with ISR configuration
- Admin CRUD operations for SEO content and FAQ entries

### Visual Regression Tests

- Homepage before/after UI design overhaul
- Tour detail page with new StickyCTABar and SocialProofWidget
- ExitIntentPopup with discount hook layout
- SEO content pages at mobile and desktop viewports

