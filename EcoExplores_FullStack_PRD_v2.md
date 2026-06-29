# EcoExplores — Full Stack Product Requirements Document
### Version 2.0 | May 2026 | Confidential

---

## EXECUTIVE SUMMARY

EcoExplores is a boutique Himalayan travel agency based in Greater Noida building a world-class digital platform to replace its current Hostinger Horizon static site. The new platform covers four integrated systems: a public-facing Next.js website, a smart multi-step inquiry and quote engine, a role-based admin portal, and a campaign management engine for outbound marketing to a proprietary contact database.

The platform is 100% self-hosted on existing Hostinger infrastructure, uses Supabase for the database, and leverages six carefully selected open source repositories — each forked into the project's own Git repository so there is zero ongoing vendor dependency.

---

## PART 1 — OPEN SOURCE REPOS USED AND HOW

This is the direct answer to your question: yes, we use these repos, and here is exactly what we take from each one and how we own it.

### 1.1 ExcursioX (github.com/moizkamran/ExcursioX)
What it is: Open source travel CRM with booking, ticketing, and hotel management.
How we use it: We fork it and extract its booking data model — specifically the quote request schema, package entity structure, and status workflow (new → contacted → quoted → confirmed → cancelled). We rewrite the frontend in Next.js with our own design system but use its backend logic as a reference. We do not run ExcursioX as-is. We take its thinking, not its interface.
Dependency level: Zero. We copy the patterns we need into our own codebase.

### 1.2 Krayin CRM (github.com/krayin/laravel-crm)
What it is: Open source Laravel CRM with leads, pipelines, role-based access, and custom fields.
How we use it: We extract its role and permission model for our admin portal — specifically the owner vs employee access logic. We also borrow its lead pipeline structure for quote request management. Again, we rewrite in Next.js/Supabase. Krayin runs on PHP/Laravel; we are not deploying Krayin itself, we are learning from its data architecture.
Dependency level: Zero. Reference only.

### 1.3 Cal.com (github.com/calcom/cal.com)
What it is: Open source scheduling and booking platform.
How we use it: We self-host a lightweight fork for the Free Consultation booking feature. Users click "Book a Free Consultation," pick a date and time from Priyanka's available slots, and it triggers a WhatsApp notification to the team and a confirmation to the user. Cal.com handles the scheduling logic so we do not build a calendar system from scratch.
Dependency level: Low. We run our own instance. If Cal.com the company disappears, our fork keeps running forever.

### 1.4 Mautic (github.com/mautic/mautic)
What it is: Open source marketing automation — email campaigns, contact lists, segmentation, drip sequences, open rate tracking.
How we use it: This becomes the campaign engine for the proprietary contact database (lawyers, HRs, teachers, business owners). We import the Google Sheets database into Mautic, create segments by profession and geography, build email and WhatsApp campaign templates, and track engagement. Runs on PHP on the Hostinger server.
Dependency level: Zero. Fully self-hosted. You own all the data.

### 1.5 n8n (github.com/n8n-io/n8n)
What it is: Open source workflow automation — connects systems together without custom integration code.
How we use it: This is the nervous system of the entire platform. When a quote form is submitted, n8n triggers: (1) WhatsApp notification to the agent via WATI, (2) new record created in Supabase, (3) confirmation email sent via Brevo to the user, (4) Mautic contact updated. All automated. No custom webhook code needed.
Dependency level: Low. Self-hosted instance on Hostinger. The community edition has no feature limits.

### 1.6 Plausible Analytics (github.com/plausible/analytics)
What it is: Open source Google Analytics alternative. Lightweight, privacy-friendly, GDPR compliant.
How we use it: Embedded on the public website for traffic analytics, conversion tracking, and understanding which pages drive the most inquiries. No cookies, no tracking bloat, loads in under 1KB.
Dependency level: Zero. Self-hosted.

### 1.7 Mem0 (github.com/mem0ai/mem0) — Phase 2
What it is: Persistent memory layer for AI agents.
How we use it: In Phase 2, when we add an AI chatbot to the website, Mem0 gives it memory across sessions. A returning visitor who previously asked about Manali gets contextually relevant responses, not a blank slate. Apache 2.0 licensed, self-hostable.
Dependency level: Zero once self-hosted.

### 1.8 AgentMemory (github.com/rohitg00/agentmemory) — Development Tool
What it is: Memory server for AI coding agents specifically.
How we use it: During development with Claude Code, AgentMemory runs as an MCP server alongside Claude Code. It captures every decision made during development — schema choices, component names, API structure, naming conventions — and injects that context into every new Claude Code session. This means the AI agent never forgets your codebase. This is a developer tool, not a production dependency.
Dependency level: Zero. Local dev tool only.

---

## PART 2 — TECHNICAL ARCHITECTURE

### 2.1 Infrastructure Overview

```
ecoexplores.com (Hostinger — Business Plan)
│
├── /              Next.js 14 App (public website)
├── /admin         Next.js admin portal (same app, protected routes)
├── /api           Next.js API routes (backend logic)
│
├── Supabase       PostgreSQL database + Auth + Realtime
├── WATI           WhatsApp Business API (India-focused)
├── Brevo          Email delivery (free tier, 300/day)
├── Cal.com        Self-hosted consultation scheduling
├── Mautic         Self-hosted campaign engine (subdomain: campaigns.ecoexplores.com)
├── n8n            Self-hosted workflow automation (subdomain: automation.ecoexplores.com)
└── Plausible      Self-hosted analytics (subdomain: analytics.ecoexplores.com)
```

### 2.2 Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Next.js 14 (App Router) | SSG for SEO, fast, Hostinger has official starter repo |
| Styling | Tailwind CSS | Utility-first, pairs with design system |
| Database | Supabase (PostgreSQL) | Free tier, realtime, built-in auth, Hostinger has native connection wizard |
| Auth | Supabase Auth | JWT-based, role support, no extra service needed |
| Deployment | Hostinger Node.js (GitHub CI/CD) | Auto-builds on git push, Supabase connector built-in |
| WhatsApp | WATI API | India pricing, WhatsApp Business API compliant |
| Email | Brevo (Sendinblue) | 300 free emails/day, has transactional + campaigns |
| Scheduling | Cal.com (self-hosted fork) | Zero monthly cost, full ownership |
| Campaigns | Mautic (self-hosted) | Full marketing automation, runs on PHP/Hostinger |
| Automation | n8n (self-hosted) | Connects all systems, no code needed for integrations |
| Analytics | Plausible (self-hosted) | Lightweight, no cookies, privacy-safe |
| AI Features | Claude Haiku API (Anthropic) | ₹2-3/month for form suggestions |
| LLM for Dev | Claude Code + Claude Sonnet | Code generation, migration, CLAUDE.md context |

### 2.3 CLAUDE.md — Project Memory File

This file goes in the root of the project repository. Claude Code reads it at the start of every session, giving the AI agent full project context without re-explanation.

```markdown
# EcoExplores — Project Memory

## Business Context
EcoExplores is a boutique Himalayan travel agency (Greater Noida) offering
eco-conscious tours across Himachal Pradesh, Uttarakhand, and Leh Ladakh.
The platform captures leads, manages quote requests, and runs outbound
campaigns. No payment processing — all conversions happen via WhatsApp.

## Tech Stack
- Next.js 14 App Router on Hostinger Node.js hosting
- Supabase PostgreSQL (database + auth + realtime)
- Tailwind CSS with custom design tokens (see /styles/tokens.css)
- WATI for WhatsApp Business API
- Brevo for email
- n8n for workflow automation (self-hosted)
- Mautic for campaigns (self-hosted)
- Claude Haiku for AI form suggestions

## Naming Conventions
- Components: PascalCase in /components
- API routes: /app/api/[resource]/route.ts
- Database tables: snake_case (quote_requests, tour_packages, contacts)
- Environment variables: NEXT_PUBLIC_ prefix for client-side only

## Database Schema (key tables)
- tour_packages: id, name, destination, duration_days, price_from, category,
  is_active, itinerary_json, inclusions, exclusions, images_json, created_at
- quote_requests: id, name, phone, email, whatsapp, destination,
  travel_month, group_size, hotel_category, meal_preference, transport,
  special_requirements, status, assigned_to, notes, created_at
- contacts: id, name, phone, email, profession, city, state,
  source, tags, mautic_id, created_at
- admin_users: id, email, role (owner/employee), full_name, created_at
- consultation_bookings: id, cal_event_id, name, phone, destination_interest,
  scheduled_at, status, notes

## Design Tokens
Primary: #2C3E35 (Forest Slate)
Accent: #3D8B78 (Glacier Teal)
Gold: #C9952A (Summit Gold)
Background: #FAF7F2 (Alpine Mist)
Font Display: Playfair Display
Font Body: Lato
Font Mono: Space Mono

## Key Business Rules
- All bookings convert via WhatsApp — no payment flow on site
- WhatsApp number: +91 93176 23773
- Admin portal at /admin — protected by Supabase Auth
- Owner role sees all analytics + team management
- Employee role sees quote requests + package management only
- Quote status flow: new → contacted → quoted → confirmed → cancelled
- Packages are managed in admin and reflected live on public pages
- Free consultation = Cal.com booking → WhatsApp notification via n8n

## Do Not
- Do not add payment processing (Stripe, Razorpay) in Phase 1
- Do not use Vercel (we are on Hostinger)
- Do not use server components for admin portal pages (use client components)
- Do not commit .env files
```

### 2.4 Database Schema (Full)

```sql
-- Tour Packages (managed in admin, shown on public site)
CREATE TABLE tour_packages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  destination TEXT NOT NULL, -- 'himachal' | 'uttarakhand' | 'ladakh'
  category TEXT NOT NULL, -- 'adventure' | 'honeymoon' | 'spiritual' | 'wildlife' | 'bike'
  duration_days INTEGER NOT NULL,
  price_from INTEGER NOT NULL, -- in INR
  price_per TEXT DEFAULT 'person', -- 'person' | 'couple'
  tagline TEXT,
  description TEXT,
  itinerary_json JSONB, -- [{day: 1, title: '', activities: []}]
  inclusions TEXT[],
  exclusions TEXT[],
  highlights TEXT[],
  images_json JSONB, -- [{url: '', caption: '', alt: ''}]
  difficulty TEXT, -- 'easy' | 'moderate' | 'challenging'
  best_season TEXT,
  group_size_min INTEGER DEFAULT 1,
  group_size_max INTEGER DEFAULT 20,
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_seasonal_promo BOOLEAN DEFAULT false,
  promo_label TEXT, -- e.g. "Summer Special"
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quote Requests (from public smart form)
CREATE TABLE quote_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  -- Personal details
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  email TEXT,
  city TEXT,
  -- Trip details
  destination TEXT NOT NULL,
  package_id UUID REFERENCES tour_packages(id),
  travel_month TEXT NOT NULL,
  travel_year INTEGER,
  duration_preference TEXT, -- '3-4 days' | '5-6 days' | '7-8 days' | '9+ days'
  group_size INTEGER NOT NULL,
  group_type TEXT, -- 'solo' | 'couple' | 'friends' | 'family' | 'corporate'
  -- Preferences
  hotel_category TEXT, -- 'budget' | 'standard' | 'deluxe' | 'luxury'
  meal_preference TEXT, -- 'all_meals' | 'breakfast_only' | 'no_meals'
  transport_from TEXT, -- 'delhi' | 'chandigarh' | 'self_arranged'
  transport_type TEXT, -- 'shared' | 'private' | 'self_drive'
  special_requirements TEXT,
  budget_range TEXT, -- 'under_10k' | '10k_20k' | '20k_35k' | '35k_plus'
  -- Meta
  source TEXT DEFAULT 'website', -- 'website' | 'instagram' | 'whatsapp' | 'referral'
  utm_source TEXT,
  utm_campaign TEXT,
  -- Admin
  status TEXT DEFAULT 'new', -- 'new' | 'contacted' | 'quoted' | 'confirmed' | 'cancelled'
  assigned_to UUID REFERENCES admin_users(id),
  priority TEXT DEFAULT 'normal', -- 'normal' | 'high' | 'urgent'
  internal_notes TEXT,
  whatsapp_sent BOOLEAN DEFAULT false,
  follow_up_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contacts (imported from Google Sheets + new leads)
CREATE TABLE contacts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  profession TEXT, -- 'lawyer' | 'hr' | 'teacher' | 'business_owner' | 'other'
  company TEXT,
  city TEXT,
  state TEXT,
  source TEXT DEFAULT 'database', -- 'database' | 'website' | 'referral' | 'instagram'
  tags TEXT[],
  mautic_id TEXT, -- linked to Mautic contact
  has_enquired BOOLEAN DEFAULT false,
  has_booked BOOLEAN DEFAULT false,
  last_contacted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin Users
CREATE TABLE admin_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  supabase_user_id UUID UNIQUE, -- links to Supabase Auth
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'employee', -- 'owner' | 'employee'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Consultation Bookings (from Cal.com)
CREATE TABLE consultation_bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cal_booking_id TEXT UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  destination_interest TEXT,
  travel_month TEXT,
  group_size TEXT,
  message TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'scheduled', -- 'scheduled' | 'completed' | 'cancelled' | 'no_show'
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Campaign Logs (track outbound campaign performance)
CREATE TABLE campaign_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_name TEXT NOT NULL,
  channel TEXT NOT NULL, -- 'email' | 'whatsapp'
  total_sent INTEGER DEFAULT 0,
  total_delivered INTEGER DEFAULT 0,
  total_opened INTEGER DEFAULT 0,
  total_clicked INTEGER DEFAULT 0,
  total_replied INTEGER DEFAULT 0,
  total_converted INTEGER DEFAULT 0,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Testimonials
CREATE TABLE testimonials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  traveler_name TEXT NOT NULL,
  traveler_city TEXT,
  package_id UUID REFERENCES tour_packages(id),
  rating INTEGER DEFAULT 5,
  review_text TEXT NOT NULL,
  destination TEXT,
  travel_month TEXT,
  is_featured BOOLEAN DEFAULT false,
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## PART 3 — PUBLIC WEBSITE

### 3.1 Pages and Routes

```
/ — Home
/about — About EcoExplores
/destinations/himachal — Himachal Pradesh destination page
/destinations/uttarakhand — Uttarakhand destination page
/destinations/leh-ladakh — Leh Ladakh destination page
/tours/[slug] — Individual tour package page (dynamic, SSG)
/treks/shrikhand-mahadev — Spiritual trek page
/treks/churdhar — Spiritual trek page
/treks/bijli-mahadev — Spiritual trek page
/consultation — Free consultation booking page
/quote — Smart quote request form (multi-step)
/blog — Blog listing
/blog/[slug] — Individual blog post
/contact — Contact page
/privacy — Privacy policy
/sitemap.xml — Auto-generated
```

### 3.2 Home Page — Section Breakdown

Section 1 — Full Screen Hero
Full-bleed cinematic background. Video loop or parallax mountain photo. Animated badge: "Summer 2025 — Limited Slots". Headline: "The Mountains Are Calling. Will You Answer?" Sub: "Handcrafted tours across Himachal, Uttarakhand & Leh Ladakh — led by people who live here." Two CTAs: Explore Packages (primary gold) and Get Free Consultation (outline white). Data comes from: static copy.

Section 2 — Stats Bar
500+ Happy Explorers, 3 States, 12+ Years, 4.9 Stars, 100% Eco. Animated on scroll using Framer Motion or CSS counter. Data: hardcoded, editable via admin settings table.

Section 3 — Three Destination Cards
Himachal Pradesh, Uttarakhand, Leh Ladakh. Full bleed photo cards. Each shows package count pulled live from Supabase. Hover shows tagline. Click goes to destination page.

Section 4 — Featured Packages Grid
Six packages marked is_featured=true in admin. Filter tabs: All, Himachal, Uttarakhand, Ladakh, Treks, Honeymoon. Each card: photo, destination tag, duration badge, name, tagline, price, View Details button. Data: live from Supabase tour_packages.

Section 5 — Seasonal Urgency Banner
Full-width terracotta banner. Headline, subtext, live countdown timer, WhatsApp CTA. Content editable from admin settings. Toggle on/off from admin.

Section 6 — Spiritual Treks
Dark slate section. Three trek cards: Shrikhand Mahadev, Churdhar, Bijli Mahadev. Elevation, difficulty, duration badges. Data: from tour_packages where category = 'spiritual'.

Section 7 — Free Consultation CTA
Split layout. Left: headline, Priyanka's profile card. Right: embedded Cal.com booking widget or link. WhatsApp fallback button.

Section 8 — Why EcoExplores
Four icon cards. Static content.

Section 9 — Photo Gallery
Masonry grid, 12 images. Managed from admin media library.

Section 10 — Testimonials
Three featured reviews from testimonials table where is_featured=true.

Section 11 — Blog Preview
Three latest blog posts from CMS.

Section 12 — Footer
Logo, tagline, quick links by destination, contact details, social icons, newsletter signup (goes to Mautic), eco badge.

Floating element — WhatsApp chat button
Fixed bottom right. Pre-filled message: "Hi EcoExplores! I'd like to know more about your packages."

### 3.3 Individual Tour Package Page

Every tour page is statically generated (SSG) at build time from the database. When admin updates a package, it triggers an ISR (Incremental Static Regeneration) revalidation so the page updates within 60 seconds without a full redeploy.

Page sections in order:
1. Hero — package name, hero image, duration badge, sticky "Get Quote" button
2. Quick info strip — duration, group size, difficulty, best season, starting price
3. About the Tour — 2-3 paras from description field
4. Day-by-day itinerary — accordion, from itinerary_json
5. Inclusions / Exclusions — two column, from arrays in database
6. Photo gallery — from images_json
7. Pricing info — starting price, per-person or per-couple, group discount note
8. Similar packages — three cards from same destination
9. Testimonials — reviews linked to this package_id
10. Inline quote form — abbreviated 4-field version linking to full /quote page

### 3.4 SEO Configuration

Every page has a generateMetadata function in Next.js that produces:
- Title tag: "[Package Name] — [Duration] Himalayan Tour | EcoExplores"
- Meta description: first 160 chars of package description
- OG image: first package photo
- Canonical URL
- Schema.org TouristTrip structured data (helps Google understand it is a tour package)
- JSON-LD for reviews where testimonials exist

Sitemap auto-generated from all active tour pages plus static pages.

---

## PART 4 — SMART QUOTE REQUEST SYSTEM

### 4.1 Philosophy

The form is the single most important conversion element on the site. It must feel like a conversation, not a bureaucratic form. It uses AI suggestions (Claude Haiku) to pre-fill logical defaults based on earlier answers, reducing friction at every step.

### 4.2 Entry Points (User Stories)

Story 1 — Package Page "Get Quote" CTA
User reads about the Manali & Kasol tour. Clicks "Get Quote." The form opens with Destination = Himachal Pradesh and Package = Manali & Kasol pre-filled. User just fills in personal details and preferences. Two-click start.

Story 2 — Home Hero CTA "Explore Packages"
Goes to package listings. User browses, finds one they like, clicks Get Quote. Same as Story 1 with package pre-filled.

Story 3 — "I'm Not Sure" Flow
User clicks "Get Free Consultation" or "Help Me Choose." Goes to a shorter 3-field form: name, phone, and "Tell me your dream trip in one sentence." This goes into the database as a consultation request type and fires a WhatsApp notification immediately. No destination selection required.

Story 4 — WhatsApp Float Button
User clicks floating WhatsApp button. Opens WhatsApp with pre-filled message based on the page they are currently on. If on Ladakh page: "Hi EcoExplores! I'm interested in a Leh Ladakh trip. Can you help?" If on homepage: generic message. This is handled with JavaScript that reads the current route.

Story 5 — Exit Intent Popup
When user moves cursor toward closing the tab on any tour page, a modal appears: "Wait — get a free personalised quote for this trip before you go." Inline mini form: name, phone, destination. Submits to quote_requests with status = new and source = exit_intent.

Story 6 — Consultation Calendar Booking
User clicks "Book Free 30-Min Call." Opens Cal.com embedded booking. User picks date and time. Confirmation email fires via n8n. WhatsApp notification fires to Priyanka. Booking saved to consultation_bookings table.

Story 7 — Blog Post CTA
Every blog post has an inline CTA block mid-article: "Planning a trip to [destination]? Get a free personalised quote." Links to /quote with destination pre-filled based on the blog category.

### 4.3 Multi-Step Quote Form — Step by Step

The form lives at /quote and is also embeddable as a modal on any page. It uses React state to track current step and accumulated data. Progress bar at top shows Step 1 of 5.

Step 1 — Destination and Package
"Where do you want to go?"
Three large cards: Himachal Pradesh, Uttarakhand, Leh Ladakh. Each expandable to show packages as sub-options. User can select destination only (any package) or a specific package. If coming from a package page, this is pre-filled and greyed out with a "Change" link.
AI hint: none needed here.

Step 2 — Travel Details
"When and how many?"
Fields: Travel month (dropdown: May 2025 through Dec 2025 then 2026), Group size (1-2, 3-5, 6-10, 10+), Group type (Solo, Couple, Friends, Family, Corporate).
AI hint: If Leh Ladakh is selected and month is July/August, a soft suggestion appears: "July–August is peak season for Ladakh — book at least 6 weeks early for availability."
If Kedarnath or Valley of Flowers is selected and month is monsoon, AI note: "June–September is the only time Valley of Flowers blooms — great choice."

Step 3 — Preferences
"How do you like to travel?"
Hotel category (budget guesthouse, standard hotel, deluxe hotel, luxury resort) — shown with brief descriptions and price impact indicators. Meal preference (all meals included, breakfast only, no meals). Transport preference (shared vehicle from Delhi/Chandigarh, private vehicle, self-arranged — I have my own transport).
AI hint: If group size is 8+ and hotel is luxury, show: "For large groups in luxury hotels, early booking is essential. We recommend confirming 8 weeks in advance."

Step 4 — Personal Details
"Almost done — how do we reach you?"
Fields: Full name, WhatsApp number (primary), Email (optional), City of travel from.
Auto-format: phone number formatted to +91 XXXXX XXXXX as user types.
Microcopy: "We only reach out via WhatsApp — no spam, no cold calls."

Step 5 — Special Requirements (optional)
"Anything else we should know?"
Free text field with AI-generated placeholder based on destination: for Ladakh it says "e.g. I need acclimatization days, or I have altitude sickness concerns." For spiritual treks: "e.g. I have mobility concerns or I need a porter."
Budget range (optional): Under ₹10k, ₹10k–₹20k, ₹20k–₹35k, ₹35k+.
Submit button: "Send My Quote Request."

### 4.4 Post-Submission Flow

Immediately on submission:
1. Record written to quote_requests in Supabase with status = new.
2. n8n workflow triggers:
   a. WhatsApp message sent via WATI to team number: "New quote request from [Name], [destination], [travel_month], group of [size]. Reply within 1 hour."
   b. WhatsApp confirmation sent to user: "Hi [Name], we've received your quote request for [destination] in [month]. Priyanka will reach out within 2 hours. EcoExplores 🏔️"
   c. Email confirmation sent via Brevo to user (if email provided).
   d. Mautic contact created/updated with the lead details.
3. Thank you screen shown with: "We've received your request. Priyanka will WhatsApp you within 2 hours." Plus: "While you wait — read our guide to [destination]" with a blog post link.

---

## PART 5 — ADMIN PORTAL

### 5.1 Access and Roles

URL: ecoexplores.com/admin
Authentication: Supabase Auth with email + password. No social login.
Two roles:

Owner role (you) sees:
- Dashboard with KPI tiles and charts
- All quote requests across all agents
- Package management (full CRUD)
- Team management (add/remove employees, reset passwords)
- Contact database and campaign access
- WhatsApp settings and API configuration
- Analytics integration
- System settings

Employee role sees:
- Quote request inbox (all requests or only assigned ones — configurable per employee)
- Package viewer (can view, cannot edit price or delete)
- Consultation bookings list
- Basic stats on their own assigned requests only

### 5.2 Owner Dashboard

KPI tiles (top row, real-time from Supabase):
- Total quote requests this week vs last week (with % change)
- New requests today
- Requests by status (pie chart: new, contacted, quoted, confirmed, cancelled)
- Conversion rate: confirmed / total × 100
- Most requested destination this month
- Most requested package this month

Charts section:
- Weekly inquiry trend (last 12 weeks, line chart)
- Requests by destination (bar chart)
- Requests by source (pie: website, instagram, whatsapp, referral)
- Monthly confirmed bookings (bar chart)

Activity feed (right panel):
- Last 10 actions: "New quote from Rahul S. — Ladakh — 4 people"
- Real-time via Supabase Realtime subscription

Quick actions:
- Send WhatsApp broadcast (opens Mautic campaign)
- Add new package
- View pending follow-ups (requests where follow_up_date = today)

### 5.3 Quote Request Management

List view with columns: Name, Destination, Package, Travel Month, Group Size, Status (colour coded), Assigned To, Received (relative time), Actions.

Filters: status, destination, date range, assigned agent, source. Search by name or phone.

Sort: newest first by default. Can sort by follow-up date.

Request detail view (clicking any row):
- All form fields displayed cleanly
- Status dropdown (change status inline)
- Assign to dropdown (assign to agent)
- Internal notes (text area, saved to internal_notes)
- Follow-up date picker
- One-click WhatsApp button (opens WATI with pre-filled context)
- Activity log (status change history with timestamp and user)

Bulk actions: mark as contacted, assign to agent, export to CSV.

### 5.4 Package Management

Package list: shows name, destination, duration, price, status (active/inactive), featured toggle, sort order.

Add/Edit package form — all fields from the database schema exposed as form fields:
- Basic info: name, slug (auto-generated from name, editable), destination, category
- Pricing: price_from, price_per (person/couple), is_seasonal_promo, promo_label
- Content: tagline, description (rich text editor), best_season, difficulty
- Itinerary builder: day-by-day builder — add day, add activity per day, drag to reorder
- Inclusions: tag-style input, add items one by one
- Exclusions: same
- Highlights: same (for quick info strip on tour page)
- Images: upload up to 10 images, drag to reorder, set alt text per image, mark one as hero
- Settings: is_active toggle, is_featured toggle, group_size_min, group_size_max, sort_order

Save button: saves to Supabase, triggers ISR revalidation on the corresponding tour page within 60 seconds. Change is live on the public site without any deployment needed.

### 5.5 WhatsApp Settings

Settings page at /admin/settings/whatsapp:
- WATI API endpoint input field
- WATI API token input (saved as Supabase secret, never exposed to client)
- Business phone number display
- Template management: list all approved WhatsApp message templates, preview each
- Test button: send a test WhatsApp to a number to verify the connection
- Notification preferences: which events trigger WhatsApp notifications (new quote request, new consultation booking, etc.)

If the user does not yet have WATI, the settings page shows a setup guide: Step 1 register a WhatsApp Business number, Step 2 sign up for WATI, Step 3 enter credentials here.

### 5.6 Team Management (Owner Only)

Employee list with name, email, role, active status, last login.
Add employee: email, name, role (employee only — owner cannot create other owners from UI).
New employee receives email with login link via Supabase Auth.
Deactivate employee: sets is_active=false, they can no longer log in.
Per-employee settings: show all requests or assigned only.

### 5.7 Contact Database

Import Google Sheets:
- Connect via Google Sheets API (OAuth) or manual CSV export/import
- Field mapping: map sheet columns to database fields (name, phone, email, profession, city, etc.)
- Deduplication: auto-detect duplicates by phone number before import
- Import logs: show how many imported, how many skipped (duplicates), how many failed

Contact list view: name, profession, city, source, tags, has_booked status, last contacted.
Filter by profession, city, state, source, tags.
Search by name, phone, email.
Export to CSV.

Add to Mautic campaign: select contacts, choose campaign, send.

---

## PART 6 — CAMPAIGN MANAGEMENT ENGINE

### 6.1 Overview

The campaign engine uses Mautic (self-hosted on Hostinger at campaigns.ecoexplores.com) connected to the contact database in Supabase. n8n syncs contacts between Supabase and Mautic automatically.

### 6.2 Campaign Types

Email Campaigns:
- Seasonal promotions (Summer Himachal, Monsoon Treks, Festival Ladakh)
- Profession-targeted (e.g. corporate group tours for HR managers, budget treks for teachers)
- Re-engagement (contacts who enquired but did not book, 60+ days ago)
- New package announcements

WhatsApp Campaigns (via WATI broadcast):
- Controlled from admin portal under Campaigns section
- Template messages only (WhatsApp policy requirement)
- Audience selection from contact database with filters
- Schedule: pick date and time for send
- Delivery and read tracking via WATI webhooks → n8n → Supabase

### 6.3 Campaign Creation Flow in Admin

Step 1 — Choose channel (Email via Mautic or WhatsApp via WATI)
Step 2 — Select audience (filter contacts by profession, city, state, tags, has_booked)
Step 3 — Choose or create template
Step 4 — Personalisation: {{first_name}}, {{city}}, {{profession}} variables auto-populated
Step 5 — Preview message as it will appear for a sample contact
Step 6 — Schedule send (immediate or pick date/time)
Step 7 — Confirm and send

Post-send tracking: delivery rate, open rate (email), read rate (WhatsApp), reply rate, and most importantly — conversion tracking (did this contact make a quote request within 7 days of receiving the campaign).

### 6.4 Google Sheets Sync

One-time import: Upload CSV exported from Google Sheets. Admin portal parses it, shows preview, confirms field mapping, imports.

Ongoing sync: If user connects Google Sheets API via OAuth, a daily sync job runs via n8n (scheduled trigger) that checks the sheet for new rows and adds them to the contacts table. Duplicate check by phone number.

---

## PART 7 — DEVELOPMENT PLAN AND BUILD ORDER

### Phase 1 — Foundation (Week 1)

Day 1-2: Project setup
- Init Next.js 14 with App Router: npx create-next-app@latest ecoexplores
- Install Tailwind, configure design tokens from brand system
- Create CLAUDE.md in project root with full context above
- Set up Supabase project, run database schema SQL
- Connect Hostinger Node.js hosting to GitHub repo (auto-deploy on push)
- Set up environment variables on Hostinger
- Verify ecoexplores.com points to the new Next.js app

Day 3-4: Core public pages
- Home page (all 12 sections)
- Destination landing pages (3 pages)
- Tour package page template (dynamic SSG)
- Navigation (mega menu with 3 destination dropdowns)
- Footer

Day 5-7: Quote form and submission
- Multi-step quote form (/quote)
- Form submission → Supabase insert
- Basic thank you screen
- WhatsApp float button with dynamic pre-fill
- Exit intent popup

### Phase 2 — Admin Portal (Week 2)

Day 8-9: Auth and dashboard
- Supabase Auth integration (login page, protected routes)
- Admin dashboard with KPI tiles
- Real-time subscription for new quote requests

Day 10-11: Quote request management
- Request inbox with filters
- Request detail view
- Status management, notes, assign to agent

Day 12-13: Package management
- Package CRUD admin forms
- ISR revalidation on save
- Image upload via Supabase Storage

Day 14: Team management and WhatsApp settings

### Phase 3 — Integrations (Week 3)

Day 15-16: n8n workflows
- Install n8n on Hostinger (subdomain: automation.ecoexplores.com)
- WhatsApp notification on new quote (via WATI)
- Email confirmation on new quote (via Brevo)
- Cal.com booking → WhatsApp notification flow
- Google Sheets sync job

Day 17: Cal.com consultation booking
- Self-host Cal.com fork on Hostinger
- Embed on /consultation page and homepage
- Connect to n8n notification workflow

Day 18-19: Campaign engine
- Install Mautic on Hostinger (subdomain: campaigns.ecoexplores.com)
- Connect to contact database via n8n sync
- Build campaign creation flow in admin portal
- Import Google Sheets contact database

Day 20: Plausible Analytics
- Self-host Plausible
- Embed script on website
- Configure conversion goals (quote form submitted, consultation booked)

Day 21: Testing and QA
- Cross-browser testing
- Mobile responsive testing (priority: 375px iPhone SE through 428px iPhone 14)
- All form submissions tested end to end
- WhatsApp notifications confirmed working
- Admin portal all roles tested

### Phase 4 — Polish and Launch

- SEO metadata on all pages
- Schema.org structured data on all tour pages
- Sitemap generation
- Google Search Console submission
- Page speed optimization (target > 90 Lighthouse score)
- Soft launch at ecoexplores.com
- Redirect old Horizon site pages with 301 redirects to preserve any existing SEO

### Phase 5 — AI Features (Month 2+)

- AI suggestions in quote form (Claude Haiku API calls)
- Mem0 integration for returning user memory
- RAGFlow knowledge base from tour content for AI chatbot
- AI-powered itinerary builder for admin (generate itinerary draft from package name + duration)
- Campaign copy generation (Claude generates personalised campaign messages for segments)

---

## PART 8 — COST BREAKDOWN

| Service | Cost | Notes |
|---------|------|-------|
| Hostinger plan | Already paid | Covers website, Mautic, n8n, Cal.com, Plausible |
| Supabase | Free | Up to 500MB database, 2GB storage |
| WATI (WhatsApp) | ~₹2,500/month | Required for WhatsApp Business API |
| Brevo (Email) | Free | 300 emails/day, unlimited contacts |
| Claude Haiku API | ~₹200/month | AI form suggestions |
| Domain (ecoexplores.com) | Already owned | DNS on Hostinger hPanel |
| Total new monthly cost | ~₹2,700/month | |

---

## PART 9 — CLAUDE CODE PROMPT TO START

When you open Claude Code in your project directory for the first time, use this prompt:

"Read CLAUDE.md for full project context. Then set up the Next.js 14 project structure with App Router, Tailwind CSS with the EcoExplores design tokens (Forest Slate #2C3E35, Glacier Teal #3D8B78, Summit Gold #C9952A, font families Playfair Display and Lato), and Supabase client configuration. Create the folder structure for the project with /app for pages, /components for UI components split into /ui, /sections, and /layout, /lib for Supabase client and utility functions, /types for TypeScript interfaces matching the database schema in CLAUDE.md, and /styles for global CSS and tokens. Do not start building pages yet — just the foundation and confirm each piece works before proceeding."

---

## PART 10 — SUCCESS METRICS AT 90 DAYS

- Quote requests per week: target 20+
- Consultation bookings per week: target 5+
- Confirmed bookings per month: target 8+
- WhatsApp campaign open rate: target 60%+
- Email campaign open rate: target 25%+
- Google Lighthouse score: 90+ on all pages
- Page 1 Google ranking for: "Manali tour package from Delhi", "Leh Ladakh eco tour", "Kedarnath trek package"
- Organic Instagram reach driven to website: 500 visits/week from bio link

---

*EcoExplores Platform PRD v2.0 — Ready for implementation with Claude Code*
*Leave only footprints. Take only memories.*
