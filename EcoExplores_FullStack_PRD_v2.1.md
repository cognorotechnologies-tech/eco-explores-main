# EcoExplores — Full Stack PRD v2.1
### Updated: May 2026 | Includes Complete Design System + Image Management

---

## WHAT IS NEW IN v2.1

Two major additions to the original PRD:

Part 11 — Complete Public Page Design Specifications. Every public page is designed down to the pixel — layout grids, spacing, typography scale, component specifications, motion/animation behaviour, responsive breakpoints, and section-by-section visual direction. This is the design brief you hand to Claude Code and it will produce world-class output.

Part 12 — Image Management System. A complete media library in the admin panel where images can be uploaded directly or added by URL. Images are organised by type, linked to specific packages and sections, and reflected live on public pages. Every image on every public page is manageable without touching code.

All original parts (1 through 10) remain unchanged. This document is the complete single source of truth.

---

## PART 1 — OPEN SOURCE REPOS USED AND HOW

ExcursioX — fork and extract booking data model and quote request schema. Zero ongoing dependency.

Krayin CRM — fork and extract role/permission model and lead pipeline structure. Zero ongoing dependency.

Cal.com — fork and self-host for consultation booking. Your instance, your server, permanent.

Mautic — fork and self-host for campaign management. Runs on Hostinger at campaigns.ecoexplores.com.

n8n — fork and self-host for workflow automation. Runs on Hostinger at automation.ecoexplores.com.

Plausible Analytics — fork and self-host. Runs on Hostinger at analytics.ecoexplores.com.

Mem0 — Phase 2 only, self-hosted, for AI chatbot persistent memory.

AgentMemory — local development tool only, never touches production.

---

## PART 2 — TECHNICAL ARCHITECTURE

### 2.1 Infrastructure Overview

```
ecoexplores.com         → Next.js 14 App (public + admin)
campaigns.ecoexplores.com → Mautic (self-hosted)
automation.ecoexplores.com → n8n (self-hosted)
analytics.ecoexplores.com  → Plausible (self-hosted)
booking.ecoexplores.com    → Cal.com (self-hosted)
```

All on Hostinger Business Plan. Database on Supabase free tier.

### 2.2 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 App Router |
| Styling | Tailwind CSS + custom CSS variables |
| Animations | Framer Motion |
| Icons | Lucide React |
| Rich Text | Tiptap (for package descriptions in admin) |
| Image Upload | Supabase Storage + next/image |
| Database | Supabase PostgreSQL |
| Auth | Supabase Auth |
| Deployment | Hostinger Node.js with GitHub CI/CD |
| WhatsApp | WATI API |
| Email | Brevo |
| Scheduling | Cal.com self-hosted |
| Campaigns | Mautic self-hosted |
| Automation | n8n self-hosted |
| Analytics | Plausible self-hosted |
| AI Features | Claude Haiku API |

### 2.3 CLAUDE.md — Project Memory File

```markdown
# EcoExplores — Project Memory

## Business Context
EcoExplores is a boutique Himalayan travel agency (Greater Noida) offering
eco-conscious tours across Himachal Pradesh, Uttarakhand, and Leh Ladakh.
Lead capture only — all conversions via WhatsApp. No payment processing in Phase 1.
WhatsApp: +91 93176 23773

## Tech Stack
- Next.js 14 App Router on Hostinger Node.js hosting
- Supabase PostgreSQL + Auth + Storage + Realtime
- Tailwind CSS with custom design tokens in /styles/tokens.css
- Framer Motion for animations
- WATI for WhatsApp Business API
- Brevo for transactional email
- n8n for workflow automation (self-hosted)
- Mautic for campaigns (self-hosted)
- Claude Haiku for AI form suggestions
- Tiptap for rich text editing in admin
- Supabase Storage for image uploads

## Design System — ALWAYS USE THESE VALUES
Colors:
  --forest: #2C3E35       (primary dark)
  --teal: #3D8B78         (accent)
  --teal-light: #5BA898   (hover states)
  --gold: #C9952A         (CTAs, highlights)
  --gold-light: #E8B84B   (gold hover)
  --terra: #A0522D        (urgency, earth tones)
  --mist: #F5F0E8         (light background)
  --deep: #1A2420         (darkest — hero, footer)
  --trail: #4A5568        (body text)
  --cream: #FAF7F2        (default page background)
  --white: #FEFEFE

Typography:
  Display/Hero: Playfair Display (serif) — imported from Google Fonts
  Body: Lato — imported from Google Fonts
  Mono/Labels: Space Mono — imported from Google Fonts

Spacing scale (use these only):
  4px, 8px, 12px, 16px, 20px, 24px, 32px, 40px, 48px, 64px, 80px, 96px, 128px

Border radius: 2px for buttons/badges, 4px for cards, 8px for modals

Shadows:
  card: 0 4px 24px rgba(44,62,53,0.08)
  card-hover: 0 16px 48px rgba(44,62,53,0.16)
  modal: 0 24px 80px rgba(26,36,32,0.3)

## Naming Conventions
- Components: PascalCase in /components
- Sections: /components/sections/[SectionName].tsx
- UI primitives: /components/ui/[ComponentName].tsx
- API routes: /app/api/[resource]/route.ts
- Database tables: snake_case
- CSS classes: follow Tailwind, custom classes only for complex animations

## Database Schema (key tables)
- tour_packages: id, name, slug, destination, category, duration_days,
  price_from, price_per, tagline, description, itinerary_json,
  inclusions, exclusions, highlights, hero_image_id, images_json,
  difficulty, best_season, group_size_min/max, is_active, is_featured,
  is_seasonal_promo, promo_label, sort_order
- quote_requests: id, full_name, phone, whatsapp, email, city,
  destination, package_id, travel_month, travel_year, duration_preference,
  group_size, group_type, hotel_category, meal_preference, transport_from,
  transport_type, special_requirements, budget_range, source,
  status, assigned_to, priority, internal_notes, follow_up_date
- media_library: id, filename, original_name, url, storage_path,
  source_type, alt_text, caption, width, height, size_bytes,
  section_tag, package_id, destination, is_active, sort_order
- site_settings: key, value, type, section, label, description
- contacts: id, full_name, phone, email, profession, city, state, source, tags
- admin_users: id, supabase_user_id, full_name, email, role, is_active
- consultation_bookings: id, cal_booking_id, full_name, phone, email,
  destination_interest, scheduled_at, status, notes
- testimonials: id, traveler_name, traveler_city, package_id, rating,
  review_text, destination, is_featured, photo_url

## Key Business Rules
- No payment processing in Phase 1
- Admin saves package → ISR revalidation fires → public page updates in 60 seconds
- Admin uploads image → Supabase Storage → URL stored in media_library → referenced by packages/settings
- Owner role: full access including analytics, campaigns, team management
- Employee role: quote requests and package viewing only
- Quote status flow: new → contacted → quoted → confirmed → cancelled

## Do Not
- Do not use Vercel
- Do not add payment processing in Phase 1
- Do not use server components for admin portal pages
- Do not commit .env files
- Do not use generic stock photo UI — every image placeholder should reference media_library
```

### 2.4 Database Schema (Complete)

```sql
-- Media Library (central image management)
CREATE TABLE media_library (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  filename TEXT NOT NULL,
  original_name TEXT,
  url TEXT NOT NULL,              -- public URL (Supabase Storage or external)
  storage_path TEXT,              -- Supabase Storage path (null if URL-based)
  source_type TEXT DEFAULT 'upload', -- 'upload' | 'url'
  alt_text TEXT,
  caption TEXT,
  width INTEGER,
  height INTEGER,
  size_bytes INTEGER,
  -- Organisation
  section_tag TEXT,               -- 'hero' | 'gallery' | 'package' | 'destination' | 'team' | 'blog'
  package_id UUID,                -- linked package (nullable)
  destination TEXT,               -- 'himachal' | 'uttarakhand' | 'ladakh' | 'general'
  -- Display
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  uploaded_by UUID,               -- admin user id
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tour Packages
CREATE TABLE tour_packages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  destination TEXT NOT NULL,
  category TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  price_from INTEGER NOT NULL,
  price_per TEXT DEFAULT 'person',
  tagline TEXT,
  description TEXT,
  itinerary_json JSONB,
  inclusions TEXT[],
  exclusions TEXT[],
  highlights TEXT[],
  hero_image_id UUID REFERENCES media_library(id),
  images_json JSONB,              -- ordered array of media_library ids
  difficulty TEXT,
  best_season TEXT,
  group_size_min INTEGER DEFAULT 1,
  group_size_max INTEGER DEFAULT 20,
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_seasonal_promo BOOLEAN DEFAULT false,
  promo_label TEXT,
  sort_order INTEGER DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Site Settings (all configurable content from admin)
CREATE TABLE site_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  type TEXT DEFAULT 'text',     -- 'text' | 'image_id' | 'boolean' | 'number' | 'json' | 'richtext'
  section TEXT,                  -- 'hero' | 'stats' | 'urgency' | 'seo' | 'contact' | 'social'
  label TEXT,                    -- human-readable label shown in admin
  description TEXT,              -- helper text in admin
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed site_settings with defaults
INSERT INTO site_settings (key, value, type, section, label) VALUES
  ('hero_headline', 'The Mountains Are Calling. Will You Answer?', 'text', 'hero', 'Hero Headline'),
  ('hero_subheadline', 'Handcrafted tours across Himachal, Uttarakhand & Leh Ladakh — led by people who live here.', 'text', 'hero', 'Hero Sub-headline'),
  ('hero_video_url', '', 'text', 'hero', 'Hero Background Video URL (optional)'),
  ('hero_image_id', '', 'image_id', 'hero', 'Hero Background Image'),
  ('urgency_enabled', 'true', 'boolean', 'urgency', 'Show Urgency Banner'),
  ('urgency_headline', 'Rohtang is Open. Pangong is Crystal Blue. You''re Still at Your Desk.', 'text', 'urgency', 'Urgency Headline'),
  ('urgency_subtext', 'Book any June–August package and get a free EcoExplores travel kit.', 'text', 'urgency', 'Urgency Sub-text'),
  ('urgency_cta_text', 'Claim Offer — WhatsApp Now', 'text', 'urgency', 'Urgency CTA Button Text'),
  ('urgency_deadline', '2025-08-31', 'text', 'urgency', 'Offer Deadline Date (YYYY-MM-DD)'),
  ('stats_explorers', '500+', 'text', 'stats', 'Stat: Happy Explorers'),
  ('stats_states', '3', 'text', 'stats', 'Stat: States'),
  ('stats_years', '12+', 'text', 'stats', 'Stat: Years Experience'),
  ('stats_rating', '4.9', 'text', 'stats', 'Stat: Average Rating'),
  ('contact_phone', '+91 93176 23773', 'text', 'contact', 'Phone Number'),
  ('contact_email', 'info@ecoexplores.com', 'text', 'contact', 'Email Address'),
  ('contact_address', 'Golden-I, Greater Noida West, UP', 'text', 'contact', 'Office Address'),
  ('contact_whatsapp', '+919317623773', 'text', 'contact', 'WhatsApp Number (no spaces/dashes)'),
  ('social_instagram', 'https://instagram.com/ecoexplores', 'text', 'social', 'Instagram URL'),
  ('social_youtube', 'https://youtube.com/@ecoexplores', 'text', 'social', 'YouTube URL'),
  ('social_facebook', '', 'text', 'social', 'Facebook URL'),
  ('seo_default_title', 'EcoExplores — Himalayan Tours & Treks', 'text', 'seo', 'Default SEO Title'),
  ('seo_default_description', 'Handcrafted eco-conscious tours across Himachal Pradesh, Uttarakhand and Leh Ladakh. Free consultation. Expert local guides.', 'text', 'seo', 'Default Meta Description'),
  ('expert_name', 'Priyanka Luthra', 'text', 'team', 'Expert Name (for consultation section)'),
  ('expert_title', 'Himalayan Travel Expert · 12 Years Experience', 'text', 'team', 'Expert Title'),
  ('expert_photo_id', '', 'image_id', 'team', 'Expert Profile Photo'),
  ('himachal_hero_image_id', '', 'image_id', 'destinations', 'Himachal Pradesh Hero Image'),
  ('uttarakhand_hero_image_id', '', 'image_id', 'destinations', 'Uttarakhand Hero Image'),
  ('ladakh_hero_image_id', '', 'image_id', 'destinations', 'Leh Ladakh Hero Image'),
  ('footer_tagline', 'Leave only footprints. Take only memories.', 'text', 'footer', 'Footer Tagline');

-- Quote Requests
CREATE TABLE quote_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  email TEXT,
  city TEXT,
  destination TEXT NOT NULL,
  package_id UUID REFERENCES tour_packages(id),
  travel_month TEXT NOT NULL,
  travel_year INTEGER,
  duration_preference TEXT,
  group_size INTEGER NOT NULL,
  group_type TEXT,
  hotel_category TEXT,
  meal_preference TEXT,
  transport_from TEXT,
  transport_type TEXT,
  special_requirements TEXT,
  budget_range TEXT,
  source TEXT DEFAULT 'website',
  utm_source TEXT,
  utm_campaign TEXT,
  status TEXT DEFAULT 'new',
  assigned_to UUID REFERENCES admin_users(id),
  priority TEXT DEFAULT 'normal',
  internal_notes TEXT,
  whatsapp_sent BOOLEAN DEFAULT false,
  follow_up_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contacts, Admin Users, Consultation Bookings, Testimonials, Campaign Logs
-- (same as PRD v2.0 — no changes)
```

---

## PART 3 — PUBLIC WEBSITE

### 3.1 Pages and Routes
(Same as v2.0)

### 3.2 Home Page — Section Breakdown
(Same as v2.0 — all content now sourced from site_settings and media_library)

---

## PART 4 — SMART QUOTE REQUEST SYSTEM
(Same as v2.0)

---

## PART 5 — ADMIN PORTAL
(Same as v2.0 — extended with image management in Part 12)

---

## PART 6 — CAMPAIGN MANAGEMENT ENGINE
(Same as v2.0)

---

## PART 11 — COMPLETE PUBLIC PAGE DESIGN SPECIFICATIONS

### 11.1 Design Foundation

The EcoExplores design language is editorial, cinematic, and deeply rooted in the Himalayas. The reference aesthetic sits between Black Tomato (luxury expedition), Much Better Adventures (authentic indie travel), and National Geographic (visual authority). It is not a generic Indian travel agency website. Every design decision reinforces that EcoExplores is an expert, not an aggregator.

Core design principles:
1. Whitespace is the luxury. Never fill space for the sake of it.
2. Typography does the heavy lifting. Big, confident Playfair Display headlines command attention before any image loads.
3. Images are cinematic, not decorative. Every image should make someone feel something.
4. Dark and light sections alternate deliberately. The rhythm of dark → light → dark creates visual breathing.
5. Gold is sacred. Only use Summit Gold (#C9952A) for primary CTAs and the most important highlights. Never overuse it.


### 11.2 Global Design Tokens (Tailwind Config Extension)

```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        forest: '#2C3E35',
        teal: { DEFAULT: '#3D8B78', light: '#5BA898' },
        gold: { DEFAULT: '#C9952A', light: '#E8B84B' },
        terra: '#A0522D',
        mist: '#F5F0E8',
        deep: '#1A2420',
        trail: '#4A5568',
        cream: '#FAF7F2',
      },
      fontFamily: {
        display: ['Playfair Display', 'Georgia', 'serif'],
        body: ['Lato', 'system-ui', 'sans-serif'],
        mono: ['Space Mono', 'monospace'],
      },
      fontSize: {
        'display-xl': ['clamp(48px, 7vw, 96px)', { lineHeight: '1.0', letterSpacing: '-0.02em' }],
        'display-lg': ['clamp(36px, 5vw, 72px)', { lineHeight: '1.05', letterSpacing: '-0.01em' }],
        'display-md': ['clamp(28px, 4vw, 52px)', { lineHeight: '1.1' }],
        'display-sm': ['clamp(22px, 3vw, 36px)', { lineHeight: '1.2' }],
        'body-lg': ['18px', { lineHeight: '1.8' }],
        'body-md': ['16px', { lineHeight: '1.75' }],
        'body-sm': ['14px', { lineHeight: '1.7' }],
        'label': ['11px', { lineHeight: '1.5', letterSpacing: '0.2em' }],
      },
      spacing: {
        'section': '100px',
        'section-sm': '64px',
      },
      boxShadow: {
        'card': '0 4px 24px rgba(44,62,53,0.08)',
        'card-hover': '0 16px 48px rgba(44,62,53,0.16)',
        'modal': '0 24px 80px rgba(26,36,32,0.3)',
      },
      borderRadius: {
        'btn': '2px',
        'card': '4px',
        'modal': '8px',
      },
      transitionTimingFunction: {
        'eco': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      }
    }
  }
}
```


### 11.3 Typography System

Display XL (96px desktop, 48px mobile): Playfair Display 400. Used only for hero headlines.

Display LG (72px desktop, 36px mobile): Playfair Display 400 or 700. Used for section hero headings.

Display MD (52px desktop, 28px mobile): Playfair Display 400. Used for section titles.

Display SM (36px desktop, 22px mobile): Playfair Display 400. Used for card headings, sub-sections.

Eyebrow: Space Mono 400, 11px, 0.2em letter spacing, UPPERCASE. Used above every major heading. Always in Glacier Teal (#3D8B78).

Body LG: Lato 300, 18px, 1.8 line height. Used for hero sub-headlines and important descriptions.

Body MD: Lato 400, 16px, 1.75 line height. Used for general body text.

Body SM: Lato 400, 14px, 1.7 line height. Used for card descriptions, meta info.

Label: Lato 700, 12px, UPPERCASE, 0.1em letter spacing. Used for tags, badges, button text.

Italic accent: Playfair Display italic. Used sparingly inside headlines for emotional emphasis. Example: "The Mountains Are Calling. Will You <em>Answer?</em>"


### 11.4 Button System

Primary Button (Summit Gold):
Background: #C9952A. Text: #1A2420 (deep dark, not white — high contrast on gold). Padding: 16px 36px. Font: Lato 700, 13px, 2px letter spacing, UPPERCASE. Border radius: 2px. Border: 2px solid #C9952A. Hover: background #E8B84B, transform translateY(-1px). Transition: 200ms eco curve. Active: transform translateY(0).

Secondary Button (Outline Dark):
Background: transparent. Text: #2C3E35. Border: 2px solid #2C3E35. Same padding and typography as primary. Hover: background #2C3E35, text white.

Outline Light (for dark backgrounds):
Background: transparent. Text: white. Border: 2px solid rgba(255,255,255,0.4). Hover: border-color #5BA898, text #5BA898.

Ghost Button:
Background: transparent. Text: #3D8B78. No border. Underline on hover. Used for secondary links like "Learn More."

Icon Button:
Circle 44px. Background varies. Used for social links and close buttons.

WhatsApp Button (floating):
56px circle. Background: #25D366. White WhatsApp SVG icon 28px. Box shadow: 0 4px 20px rgba(37,211,102,0.4). Fixed bottom-right at 28px. Hover: scale 1.1. Pulse ring animation: 0 0 0 8px rgba(37,211,102,0.2) fading outward.


### 11.5 Navigation Design

Height: 72px fixed. Background: rgba(26,36,32,0.92) with backdrop-filter blur(12px). Transition from transparent to filled as user scrolls past 80px.

Left side: Logo SVG (mountain peak with leaf) + wordmark "Eco Explores" in Playfair Display 22px. "Eco" in white, "Explores" in #5BA898.

Centre: Desktop navigation links. Lato 700, 12px, 1.5px letter spacing, UPPERCASE. Text: rgba(255,255,255,0.75). Hover: #E8B84B with 200ms fade. Active page: white.

Destinations mega menu: On hover of "Destinations," a full-width dropdown panel appears. Dark background (#1A2420). Three columns for Himachal, Uttarakhand, Ladakh. Each column has a small destination image (60×60px from media_library), the destination name, and 4-5 package links beneath it. Smooth 200ms fade-in with 4px translateY animation.

Right side: "Free Consultation" — gold filled button (smaller variant, 10px 20px padding).

Mobile (below 768px): Hamburger icon (three lines morphing to X). Full-screen dark overlay menu. Destinations expand accordion-style. Same gold CTA at bottom. Menu slides in from right with 300ms ease.


### 11.6 Home Page — Complete Visual Design

SECTION 1 — HERO (100vh minimum)

Layout: Full viewport height. Background fills entire section.

Background layers (in order, back to front):
Layer 1: Full-bleed image from site_settings hero_image_id. next/image with fill, object-cover, priority loading. Fallback: deep green gradient if no image set.
Layer 2: Radial gradient overlay: radial-gradient(ellipse 80% 60% at 70% 50%, rgba(61,139,120,0.12) 0%, transparent 60%).
Layer 3: Linear gradient: linear-gradient(to right, rgba(26,36,32,0.85) 0%, rgba(26,36,32,0.4) 50%, transparent 100%). This makes left side dark for text readability while letting the right side show the image.
Layer 4: SVG mountain silhouettes at bottom. Three layers of mountain peaks at different opacities (0.15, 0.25, 0.45) creating depth. Colours: #3D8B78, #2C3E35, #1A2420.

Content (left-aligned, max-width 680px, left 8% padding):
- Animated badge: pill shape, border 1px solid rgba(201,149,42,0.35), background rgba(201,149,42,0.12). Pulse dot (6px circle, #C9952A, 2s pulse animation) + text in Space Mono 11px uppercase teal: "Summer 2025 — Limited Slots Remaining." Fade in with 0.3s delay.
- Headline: Playfair Display, display-xl size, white. Two or three lines. Italic accent on emotional word (e.g. "Calling", "Answer"). Fade up animation, 0.5s delay, 60px translateY.
- Sub-headline: Lato 300, 18px, rgba(255,255,255,0.7), max-width 520px. Fade up, 0.7s delay.
- CTA row: Two buttons side by side, 16px gap. Primary gold "Explore Packages." Outline light "Get Free Consultation." Fade up, 0.9s delay.

Scroll indicator: Bottom centre. "Scroll" in Space Mono 10px uppercase, rgba(255,255,255,0.4). Arrow icon below. Bounce animation 2s infinite.

Right side (desktop only): Floating stats card. Semi-transparent dark card (rgba(26,36,32,0.7), 1px solid rgba(61,139,120,0.2), backdrop blur). Shows: 4.9★ rating, "500+ Explorers," "12+ Years." Fades in with 1.2s delay.

Mobile: Full-screen background, content left-padded 24px. Both CTAs stack vertically. Stats card hidden.


SECTION 2 — STATS BAR

Background: #1A2420 (deep).
Border: 1px solid rgba(61,139,120,0.2) top and bottom.
Padding: 28px 8%.
Layout: Flexbox, space-between, flex-wrap for mobile.

Five stats with vertical dividers between them (1px rgba(255,255,255,0.1), 40px tall).

Each stat:
- Number: Playfair Display 36px, #E8B84B (gold light). Animated counter on scroll entry (counts up from 0 using Framer Motion).
- Label: Space Mono 10px uppercase, rgba(255,255,255,0.5), 2px letter spacing.

Mobile: wraps to 2×3 grid, dividers hidden.


SECTION 3 — DESTINATION PILLARS

Background: #FAF7F2 (cream). Padding: 100px 8%.

Header block:
- Eyebrow: Space Mono 11px, uppercase, teal, "Where Do You Want To Go."
- Heading: Playfair Display display-md. "Three Regions. Infinite <em>Stories.</em>"
- Body: Lato 300, 17px, trail colour, max-width 600px.

Three cards grid: 3 columns, 2px gap between cards. Total height 520px on desktop.

Each card:
- Full-bleed background: next/image from destination hero image (site_settings: himachal_hero_image_id etc.). object-cover, transition scale 1.0 → 1.06 on hover, 600ms eco curve.
- Overlay: linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.3) 50%, transparent 100%).
- Additional tint: rgba(destination-colour, 0.15) — teal tint for Himachal, brown for Uttarakhand, blue for Ladakh.
- Corner radius: 0 (cards sit flush with 2px gap between them for editorial look).

Card content (bottom-aligned):
- Region label: Space Mono 10px uppercase, gold-light, 3px letter spacing.
- Destination name: Playfair Display 36px, white, 2-line max.
- Package count: Lato 13px, rgba(255,255,255,0.6). Pulled live from count of active packages per destination.
- Arrow link: Lato 700 12px uppercase, teal-light. "Explore Region →." On hover, arrow slides right 6px.

Hover state: Scale image, slightly increase overlay opacity, destination name slides up 4px.

Mobile: stacks to single column, each card 280px tall.


SECTION 4 — FEATURED PACKAGES

Background: white. Padding: 100px 8%.

Header + filter tabs:
Filter tabs: Horizontal scrollable row on mobile. Each tab: Lato 700 12px uppercase, 8px 20px padding, 2px border radius. Inactive: border 1.5px solid rgba(44,62,53,0.2), text trail colour. Active/hover: background forest, text white. Smooth 200ms fill transition.

Package cards grid: 3 columns desktop, 2 columns tablet, 1 column mobile. 24px gap. Cards animated in on tab change with 200ms stagger fade.

Package card anatomy:

Image area (height 220px):
- next/image fill, object-cover. Scale on card hover.
- Top-left badge: package duration (e.g. "5D / 4N"). Background #1A2420, white text, Space Mono 10px uppercase, 5px 12px padding, 2px radius.
- Top-right tag: destination label. Semi-transparent coloured background per destination (teal=Himachal, terra=Uttarakhand, deep blue=Ladakh). Same font as duration badge.
- If is_seasonal_promo=true: bottom-left promo ribbon. Background gold. Label text from promo_label field.
- Image source: hero_image_id from tour_packages → resolved to media_library URL.

Body (padding 24px):
- Package name: Playfair Display 20px, forest, 1.2 line height.
- Tagline: Lato 300 13px, trail, italic, 1.6 line height, max 2 lines with text-ellipsis.
- Meta pills row: 3-4 highlight items from highlights array. Each: emoji icon + text, Space Mono 11px, trail colour, 2px spacing.

Footer (padding-top 16px, border-top 1px solid rgba(44,62,53,0.1)):
- Price block: "Starting from" in Space Mono 10px uppercase trail. Price in Playfair Display 22px gold. "/person" or "/couple" in 11px trail.
- CTA: "View Details" — small teal filled button, right-aligned.

Card hover: translateY(-6px), box-shadow card-hover. Transition 300ms eco.


SECTION 5 — URGENCY BANNER

Show/hide controlled by site_settings urgency_enabled.
If disabled, this section does not render at all.

Background: #A0522D (terra). Linear gradient overlay for texture.
Padding: 60px 8%. Text-center.

Content (all from site_settings):
- Label: Space Mono 11px uppercase, rgba(255,255,255,0.7). "☀️ Summer 2025 Special Offer."
- Headline: Playfair Display display-md, white, from urgency_headline setting.
- Sub: Lato 300 16px, rgba(255,255,255,0.8), from urgency_subtext setting.

Countdown timer:
Four boxes: Days, Hours, Mins, Secs. Each box: rgba(0,0,0,0.3) background, 16px 24px padding, 4px radius. Number: Playfair Display 36px white. Label: Space Mono 10px uppercase rgba(255,255,255,0.6). Timer calculated from urgency_deadline site setting. When deadline passes, entire urgency section auto-hides.

CTA: White filled button with terra text. Text from urgency_cta_text setting. Links to WhatsApp pre-filled with urgency message.


SECTION 6 — SPIRITUAL TREKS

Background: #1A2420 (deep). Padding: 100px 8%.

Header:
- Eyebrow: teal. "Where Adventure Meets Devotion."
- Heading: Playfair Display white. "Sacred Peaks. <em>Timeless Journeys.</em>"

Three trek cards: horizontal layout on desktop, stacked on mobile.

Each trek card: dark semi-transparent card (rgba(255,255,255,0.04), border rgba(255,255,255,0.08), border-radius 4px). Background image from trek's hero_image_id with heavy dark overlay.

Card content:
- Trek name: Playfair Display 24px white.
- Short description: 2 lines, Lato 300 14px rgba(255,255,255,0.65).
- Three stat chips: elevation, distance, difficulty. Each: Space Mono 10px uppercase, gold-light text, rgba(201,149,42,0.15) background, 4px 12px padding.
- CTA: Ghost button, teal, "View Trek."

Mountain silhouette SVG decoration at bottom of section, very low opacity.


SECTION 7 — FREE CONSULTATION

Background: #2C3E35 (forest). Padding: 100px 8%.
Two-column grid, 80px gap, aligned centre.

Left column:
- Eyebrow: gold-light. "100% Free · No Commitment."
- Heading: Playfair Display white. "Not Sure Which Trip Is <em>Right for You?</em>"
- Body: Lato 300 17px rgba(255,255,255,0.65). 2 paragraphs.

Expert card (inside left column):
- Background: rgba(255,255,255,0.07), border rgba(61,139,120,0.2), radius 4px. Padding 24px.
- Expert photo: 64px circle. Loaded from site_settings expert_photo_id → media_library. Fallback: initials avatar in teal.
- Name: Playfair Display 18px white.
- Title: Space Mono 12px, rgba(255,255,255,0.55), 1px letter spacing.
- Experience line: Lato 13px, teal-light.

Three process steps below expert card:
Each step: number in gold circle (24px), step title Lato 700 14px white, step description Lato 300 13px rgba(255,255,255,0.55).
Step 1: Submit your request. Step 2: We call within 4 hours. Step 3: Receive your custom plan.

Right column — Consultation form:
White card, 4px radius, 40px padding, box-shadow modal.
- Form title: Playfair Display 22px forest.
- All form fields styled consistently: label (Space Mono 11px uppercase trail), input (border 1.5px solid rgba(44,62,53,0.15), padding 12px 16px, Lato 14px, focus: border-color teal). Radius 2px.
- Row layout for Name + Phone, Travel Month + Group Size.
- Destination dropdown.
- Submit button: full width, forest background, white text.
- Note: "We respond within 4 hours · No spam, ever."


SECTION 8 — WHY ECOEEXPLORES

Background: cream. Padding: 100px 8%.

Four cards: 4-column desktop, 2-column tablet, 1-column mobile. 32px gap.

Each card: white background, 1px border rgba(44,62,53,0.08), 4px radius, 36px 28px padding. Hover: translateY(-4px), box-shadow card-hover.

Card anatomy:
- Icon container: 52px × 52px, rgba(61,139,120,0.1) background, 4px radius. SVG icon 26px in teal.
- Title: Playfair Display 18px forest, 1.2 line height.
- Description: Lato 300 14px trail, 1.7 line height.


SECTION 9 — PHOTO GALLERY

Background: white. Padding: 80px 8%.

Masonry grid: 4 columns desktop, 3 tablet, 2 mobile. CSS columns (not JS masonry library — faster, no layout shift). 8px gap.

Each image:
- next/image with aspect-ratio preserved.
- Overlay on hover: rgba(26,36,32,0.5) with 300ms fade.
- Destination label: appears on hover, Space Mono 10px uppercase gold-light, bottom-left.
- Images from media_library where section_tag = 'gallery' and is_active = true, ordered by sort_order.
- Lightbox: click opens full-screen image with navigation arrows. Background rgba(0,0,0,0.95). Caption from media_library.caption field.

"View All Photos" ghost button centred below grid.


SECTION 10 — TESTIMONIALS

Background: #1A2420 (deep). Padding: 100px 8%.

Three-column card grid desktop, single column mobile. 24px gap.

Each testimonial card:
- Background: rgba(255,255,255,0.05), border rgba(255,255,255,0.08), 4px radius, 32px padding.
- Stars: 5 gold stars (★★★★★), 16px, 2px letter spacing.
- Review text: Playfair Display italic 15px, rgba(255,255,255,0.75), 1.75 line height. Max 4 lines with expand option.
- Author row: 42px avatar circle (photo from testimonials.photo_url or initials fallback in teal), name in Lato 700 14px white, city in Space Mono 12px rgba(255,255,255,0.4), package/destination in Space Mono 11px teal-light.

Data: from testimonials where is_featured=true. Ordered by created_at desc. Shows latest 3.


SECTION 11 — BLOG PREVIEW

Background: cream. Padding: 80px 8%.

Three blog post cards. 3-column grid.

Each card: white background, hover shadow, 4px radius, overflow hidden.
- Cover image: 200px height, next/image cover. From media_library.
- Body: 24px padding.
- Category tag: Space Mono 10px uppercase teal, teal-light background, 4px 10px padding.
- Title: Playfair Display 20px forest, 2-line clamp.
- Date + read time: Lato 12px trail.
- Excerpt: Lato 300 14px trail, 3-line clamp.
- "Read More" ghost button.


SECTION 12 — FOOTER

Background: #0D1A14. Top border: 1px solid rgba(255,255,255,0.06). Padding: 64px 8% 32px.

Four-column grid desktop (2fr 1fr 1fr 1fr), single column mobile.

Column 1 — Brand:
- Logo + wordmark (same as nav).
- Footer tagline: Playfair Display italic 15px rgba(255,255,255,0.45). From site_settings footer_tagline.
- Contact links: phone, email, address. Each with emoji icon. Lato 13px rgba(255,255,255,0.5). Hover: teal-light.
- Social icons row: Instagram, YouTube, Facebook SVG icons, 20px, rgba(255,255,255,0.4). Hover: white.
- Eco badge: "🌿 Responsible Tourism Certified" Space Mono 10px uppercase, teal.

Columns 2-4: Destination link lists. Title: Space Mono 10px uppercase gold-light. Links: Lato 13px rgba(255,255,255,0.45), hover teal-light.

Footer bottom bar: border-top rgba(255,255,255,0.07), padding-top 24px. Copyright left, eco text right.


### 11.7 Individual Tour Package Page Design

URL: /tours/[slug]

Hero section (60vh minimum):
- Full-bleed background image from package hero_image_id. Parallax scroll effect (background-attachment: fixed on desktop).
- Gradient overlay: linear-gradient(to top, rgba(26,36,32,0.95) 0%, rgba(26,36,32,0.4) 40%, transparent 100%).
- Content bottom-aligned, 8% padding.
- Breadcrumb: Home → Destinations → [Destination] → [Package Name]. Space Mono 11px rgba(255,255,255,0.5).
- Package name: Playfair Display display-lg, white.
- Quick badge row: Duration badge (Space Mono, gold background), Difficulty badge (colour-coded), Season badge.

Sticky sidebar CTA bar (appears after scrolling past hero, desktop only):
- Appears from top with 200ms slide. Background white, 1px border-bottom forest/0.1.
- Left: Package name in Playfair 18px. Price in gold.
- Right: "Get Quote" primary button + "Call Us" ghost button.

Content area: Two-column layout (65% content, 35% sidebar) on desktop. Sidebar: sticky quote form.

Content sections:
1. Quick info strip: 4 tiles (Duration, Group Size, Difficulty, Best Season). Forest background, white text, icon per tile.
2. About the Tour: Playfair Display heading, Lato body text rendered from Tiptap rich text field.
3. Day-by-day itinerary: Accordion. Each day: number circle (teal), day title (Playfair 18px), activities list. Opens with smooth height animation.
4. Inclusions / Exclusions: Two-column. Inclusions: green check icon. Exclusions: red X icon. Lato 14px.
5. Photo gallery: 2×3 grid. Lightbox on click. Images from package images_json (ordered array of media_library ids).
6. Pricing card: White card, shadow. Price from (Playfair 28px gold), per-person note, group size range, seasonal note.
7. Similar packages: 3 cards from same destination, same component as homepage packages grid.
8. Testimonials: 2 testimonials linked to this package_id. Same card style as homepage.

Mobile: sidebar collapses. Sticky "Get Quote" bar stays visible at bottom.


### 11.8 Destination Landing Page Design

URL: /destinations/himachal (and uttarakhand, leh-ladakh)

Hero (80vh):
- Full-bleed image from site_settings (e.g. himachal_hero_image_id).
- Destination name: Playfair Display display-xl, white, centered.
- Tagline: Lato 300 20px italic, rgba(255,255,255,0.75), centered.
- Scroll indicator.

Region intro (cream background):
- Eyebrow, heading, two paragraphs of description.
- Key facts strip: best season, number of packages, trek difficulty range.

Package grid:
- All active packages for this destination. Same card component as homepage.
- Section heading: "All [Destination] Packages."

Best time to visit (forest background, white text):
- Month-by-month visual timeline. Each month as a pill. Colour-coded: green = great time, amber = shoulder season, red = not recommended. Description per season below.

Packing checklist (cream):
- Collapsible accordion. Category sections: Clothing, Documents, Medicines, Gear. Each item as a checkbox (decorative).

Gallery strip:
- Horizontal scroll on mobile, masonry on desktop. Images from media_library where destination = this destination.

FAQ section:
- Accordion, 5 questions, forest background.

Inline consultation CTA:
- Same as homepage section 7.


### 11.9 Free Consultation Page (/consultation)

Full page, not a section.

Background: cream.
Hero: 50vh. Full-bleed image from media_library (section_tag = 'consultation'). Dark overlay. Headline: "Plan Your Dream Mountain Escape — Free, Zero Pressure."

Below hero (white background, 80px 8% padding):
- Two-column: left is benefits + expert profile, right is Cal.com embedded booking widget.
- Expert profile: larger version of homepage card. Photo from site_settings expert_photo_id.
- Three benefits: "Free 30-minute call," "No commitment required," "Custom plan delivered within 24 hours."
- Cal.com embed: white card, 4px radius, shadow.

What happens next: Three-step horizontal flow (same as homepage consultation section).

Testimonials: Two testimonials from people who booked via consultation.


### 11.10 Smart Quote Form Page (/quote)

Background alternates light/dark per step for visual progression.

Progress bar: top of page, full-width, teal fill grows 20% per step. Step labels: Space Mono 10px uppercase.

Step cards: centred, max-width 680px. White card, 40px padding, 8px radius, shadow-modal.

Step heading: Playfair Display display-sm forest.
Step description: Lato 300 16px trail.

Destination selection cards (Step 1): Large tap targets. 3 cards horizontal. Each card has destination name, cover image (60px round image from site_settings), and package count. Selected state: teal border 2px, teal background tint, check icon.

Package sub-selection: Appears below destination cards on selection. List of package names with duration and price. Radio-style selection.

Preference inputs (Step 3): Visual card selectors for hotel category. Each option: illustration/icon, label, brief description. Selected = teal filled.

Navigation: Back and Next buttons. Next = primary gold. Back = ghost.

Mobile: Full-screen step. Back arrow top-left. Progress bar at top.


### 11.11 Responsive Breakpoints

Mobile: 375px – 767px. Single column. Nav hamburger. Sections: 64px padding.
Tablet: 768px – 1023px. Two columns where applicable. Some desktop layouts simplified.
Desktop: 1024px – 1440px. Full layouts as described above.
Wide: 1441px+. Max content width 1440px, auto margins. Background continues full width.


### 11.12 Animation System

All animations use Framer Motion. Define variants in /lib/animations.ts.

Fade up (standard section entry): opacity 0 → 1, y 30 → 0, duration 0.6s, ease "easeOut." Trigger: viewport entry with 0.2 threshold.

Stagger container: staggerChildren 0.1s. Used for card grids so cards animate in sequence.

Counter animation: Start value 0, end value = stat number, duration 1.5s, ease "easeOut." Trigger on viewport entry.

Package card hover: Spring animation, stiffness 300, damping 20.

Hero content: Three-stage fade-up with delays 0.3s, 0.5s, 0.7s, 0.9s for badge → headline → sub → CTAs.

Mega menu: Opacity 0 → 1, y -8 → 0, duration 0.2s.

Destination cards image zoom: CSS transition (not Framer) for performance. transform: scale(1.06), 600ms cubic-bezier(0.25,0.46,0.45,0.94).

Page transitions: Next.js layout animations. 300ms fade between routes.


### 11.13 Performance Standards

Lighthouse target: 90+ on all pages.

Image optimization: All images through next/image. WebP format auto-conversion. Proper sizes prop per image. Lazy loading by default, priority={true} only for above-fold images (hero, first package card in view).

Font loading: Google Fonts with font-display: swap. Preconnect links in head.

Code splitting: Next.js App Router does this automatically per route.

Critical CSS: Tailwind purges unused classes. No unused fonts loaded.

Supabase queries: All public page data fetched server-side in generateStaticParams and generateMetadata. Cached with revalidate=60 for ISR.

---

## PART 12 — IMAGE MANAGEMENT SYSTEM

### 12.1 Overview

Every image displayed anywhere on the public website is managed through a central Media Library in the admin panel. There is no hardcoded image URL anywhere in the codebase. Admin users can upload image files directly or paste external URLs. Images are organised, tagged, and linked to specific packages, destinations, or site sections. Changes reflect on the public site within 60 seconds via ISR.

### 12.2 Media Library Architecture

Supabase Storage bucket: "ecoexplores-media" (public bucket, so URLs are directly accessible).

Folder structure in Supabase Storage:
```
ecoexplores-media/
├── packages/        (tour package images)
├── destinations/    (himachal, uttarakhand, ladakh hero images)
├── gallery/         (general gallery images)
├── team/            (Priyanka and team photos)
├── blog/            (blog post cover images)
├── misc/            (consultation page, about page, etc.)
└── avatars/         (traveler review photos)
```

When an image is uploaded via the admin panel:
1. File uploaded to Supabase Storage in the appropriate folder.
2. Supabase returns the public URL.
3. A record is created in the media_library table with all metadata.
4. The image is immediately available to link to packages, settings, or sections.

When an external URL is added:
1. Admin pastes the URL (Google Drive, Cloudinary, Instagram CDN, wherever).
2. A record is created in media_library with source_type = 'url'.
3. The URL is stored directly and used as-is.
4. No file upload or storage used.

### 12.3 Admin Media Library Interface

URL: /admin/media

Layout: Two-panel. Left sidebar for filters, main area for image grid.

Left sidebar filters:
- Section tag (All, Hero, Gallery, Package, Destination, Team, Blog)
- Destination (All, Himachal, Uttarakhand, Ladakh, General)
- Source (All, Uploaded, External URL)
- Search by filename or alt text

Main grid:
- Masonry grid, 4 columns. Each image shows thumbnail, filename, and section tag badge.
- Hover: Shows overlay with "Edit," "Copy URL," and "Delete" actions.
- Selected state: teal border + check mark.
- Sort: by upload date (default), alphabetical, or manual sort_order.

Upload area (top of main panel):
- Large dashed border drag-and-drop zone: "Drop images here or click to browse." Supports JPG, PNG, WebP. Max 10MB per file. Multiple files at once supported.
- "Add by URL" button: opens modal with URL input, alt text field, section tag dropdown, destination dropdown.

Image detail modal (click any image):
All fields editable:
- Preview (large)
- URL (read-only, with copy button)
- Alt text (text input — required for SEO and accessibility)
- Caption (text input — shown in gallery lightbox)
- Section tag (dropdown)
- Destination (dropdown)
- Is active (toggle — inactive images are not shown on public pages)
- Sort order (number — controls display order within a section)
- Linked package (dropdown, optional — links image to a specific tour package)
- Replace image (upload new file, keeps same ID so all existing links stay intact)
- Delete button (with confirmation: "This image is used in X places. Are you sure?")

Bulk actions:
- Select multiple images with checkboxes.
- Bulk actions: change section tag, change destination, deactivate, delete.

### 12.4 How Images Attach to Public Pages

HERO IMAGE (homepage):
In admin Settings → Hero section, there is an "Hero Background Image" field. It shows a thumbnail of the currently selected image and an "Change Image" button that opens the media library picker in a modal. Admin selects an image, clicks "Use This Image," and the setting is saved to site_settings where key = 'hero_image_id'. The homepage reads this setting server-side and renders the image. Changes live within 60 seconds.

DESTINATION HERO IMAGES (3 images):
In admin Settings → Destinations section. Three image pickers: Himachal Pradesh Hero, Uttarakhand Hero, Leh Ladakh Hero. Same picker modal. Saved to site_settings. Loaded on destination landing pages.

PACKAGE HERO IMAGE:
On the package edit form in admin, there is a "Hero Image" image picker. This sets hero_image_id on the tour_packages record. Displayed as the main background on the tour package page and as the card thumbnail on listings.

PACKAGE GALLERY IMAGES:
Below the hero image picker on the package edit form: "Package Gallery." Admin can add up to 10 images. Drag-to-reorder. Remove with X button. Each click on "Add Image" opens the media library picker. Selected images are stored as an ordered JSON array of media_library IDs in images_json on the tour_packages record. Rendered as the gallery section on the public tour page.

SITE-WIDE IMAGE SETTINGS:
/admin/settings exposes a dedicated "Media" section with image pickers for:
- Hero background
- Himachal destination hero
- Uttarakhand destination hero
- Ladakh destination hero
- Expert (Priyanka) profile photo
- About page hero
- Consultation page hero
- Footer background texture (optional)

GALLERY SECTION (homepage):
Images with section_tag = 'gallery' and is_active = true are automatically shown in the homepage gallery section. Admin adds images to the gallery by uploading them and setting section_tag = gallery. Sort_order controls display order. No extra configuration needed.

TESTIMONIAL AVATARS:
On the testimonial edit form in admin, there is a photo picker. Selected image URL is stored in testimonials.photo_url. Falls back to initials avatar if no photo set.

BLOG POST COVER IMAGES:
On the blog post editor in admin, a "Cover Image" picker sets the blog post hero image. Stored in the blog post record and shown on blog listing cards and the post header.

### 12.5 Media Library Picker Component

This reusable React component is used everywhere an image needs to be selected in the admin. It works as follows:

Props: onSelect(imageId, imageUrl), currentImageId, allowUpload=true.

When opened:
- Modal slides in from right (or bottom on mobile).
- Shows full media library grid with search and filters.
- Currently selected image has a teal check overlay.
- Admin clicks any image to select it. Selected image highlighted.
- "Use This Image" button at bottom confirms selection.
- "Upload New" tab at top for uploading directly without leaving the flow.

State management: Uses React Context so the picker can be opened from anywhere in the admin without prop-drilling.

### 12.6 Image Loading on Public Pages — Technical Implementation

All public pages use next/image for all images. This ensures:
- Automatic WebP conversion.
- Proper lazy loading (except hero images which use priority={true}).
- Correct sizing for each breakpoint via the sizes prop.
- Blur placeholder while loading (using blurDataURL from a tiny placeholder).

Image URL resolution: A utility function in /lib/media.ts:

```typescript
// /lib/media.ts
export async function resolveImageUrl(imageId: string | null): Promise<string | null> {
  if (!imageId) return null;
  const { data } = await supabase
    .from('media_library')
    .select('url')
    .eq('id', imageId)
    .eq('is_active', true)
    .single();
  return data?.url ?? null;
}

export function getImageFallback(destination?: string): string {
  // Returns a solid CSS gradient string as fallback when no image set
  const gradients: Record<string, string> = {
    himachal: 'linear-gradient(135deg, #2C5F4A 0%, #1A3D2B 100%)',
    uttarakhand: 'linear-gradient(135deg, #4A3728 0%, #6B4C35 100%)',
    ladakh: 'linear-gradient(135deg, #1F3A5C 0%, #2D5A8E 100%)',
    default: 'linear-gradient(135deg, #2C3E35 0%, #1A2420 100%)',
  };
  return gradients[destination ?? 'default'];
}
```

Fallback behaviour: If an image ID is null or the image is not found, the component renders a CSS gradient background matching the destination colour. No broken images ever.

ISR revalidation on image change: When admin updates a package's hero image or updates a site_settings image field, the corresponding Next.js page is revalidated via:

```typescript
// /app/api/admin/revalidate/route.ts
export async function POST(req: Request) {
  const { paths } = await req.json();
  for (const path of paths) {
    await revalidatePath(path);
  }
  return Response.json({ revalidated: true });
}
```

This is called automatically from the admin save functions. Public page shows new image within 60 seconds without any deployment.

### 12.7 Supabase Storage Configuration

```sql
-- Storage bucket policy (run in Supabase SQL editor)
INSERT INTO storage.buckets (id, name, public)
VALUES ('ecoexplores-media', 'ecoexplores-media', true);

-- Allow admin users to upload
CREATE POLICY "Admin can upload media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'ecoexplores-media');

-- Allow admin users to update/delete
CREATE POLICY "Admin can manage media"
ON storage.objects FOR UPDATE OR DELETE
TO authenticated
USING (bucket_id = 'ecoexplores-media');

-- Allow public to view all media
CREATE POLICY "Public can view media"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'ecoexplores-media');
```

Max file size: 10MB per image. Enforced client-side before upload (show error if over limit) and server-side by Supabase.

Accepted formats: JPG, JPEG, PNG, WebP, AVIF.

Image dimensions: No resizing on upload (next/image handles display sizing). Originals stored as-is for maximum quality.

---

## PART 7 — DEVELOPMENT PLAN (UPDATED)

Phase 1 — Foundation (Week 1, Days 1-7): same as v2.0 plus:
- Day 2: Implement design tokens in Tailwind config and global CSS variables.
- Day 4: Build Media Library UI in admin (upload + URL add + grid view).
- Day 5: Implement MediaLibraryPicker component for use across admin.
- Day 6: Connect site_settings image fields to picker. Verify homepage hero loads from setting.

Phase 2 — Admin Portal (Week 2, Days 8-14): same as v2.0 plus:
- Day 10: Package edit form with hero image picker and gallery image reordering.
- Day 11: Supabase Storage bucket setup and upload pipeline.
- Day 12: ISR revalidation endpoint connected to all admin save actions.

Phase 3 — Integrations (Week 3): same as v2.0.

Phase 4 — Polish and Launch: Add LCP optimisation (blur placeholders for all hero images), audit all pages for missing alt text in media_library records.

---

## PARTS 8, 9, 10 — UNCHANGED FROM v2.0

Cost breakdown, Claude Code starter prompt, and 90-day success metrics remain identical to PRD v2.0.

The Claude Code starter prompt should be run after placing CLAUDE.md in the project root. The agent will have full context of the design system, image management architecture, and database schema from that single file.

---

*EcoExplores Platform PRD v2.1 — Complete with Design System and Image Management*
*Leave only footprints. Take only memories.*
