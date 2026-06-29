# Design Document: UI Design Overhaul

## Architecture Overview

This design covers seven interconnected concerns for the EcoExplores platform overhaul:

1. **Design Tokens** — Updated Tailwind configuration with brighter palette, refined shadows, and spacing
2. **Admin Sidebar Fix** — Auth propagation retry logic in the admin layout
3. **Media Upload** — Direct file upload to Supabase Storage with progress tracking
4. **Mega Menu Scrollable Dropdown** — Height-constrained package lists with scroll indicators
5. **Performance Batching** — Single-query settings retrieval replacing sequential calls
6. **Lazy Loading** — Intersection-based deferred rendering for below-the-fold homepage sections
7. **Responsive Breakpoints** — Consistent breakpoint strategy across public and admin surfaces

All changes target the existing Next.js 15 + React 19 + Tailwind CSS 3.4 stack. No new frameworks or animation libraries are introduced.

---

## 1. Design Tokens — Updated Tailwind Configuration

### Approach

Update `tailwind.config.ts` to define brighter color variants while preserving the existing hue families. The config remains the single source of truth for all visual values.

### Updated Color Palette

```typescript
// tailwind.config.ts — colors extension
colors: {
  forest: '#2C3E35',
  teal: { DEFAULT: '#3D9B84', light: '#6ECFB5' },   // brighter teal
  gold: { DEFAULT: '#D4A22E', light: '#F5CC5A' },   // brighter gold
  terra: '#B85C30',                                   // warmer terra
  mist: '#F7F3EC',
  deep: '#1A2420',
  trail: '#4A5568',
  cream: '#FBF9F4',
}
```

Key changes:
- **Teal light** shifts from `#5BA898` → `#6ECFB5` (higher luminance, stronger contrast against `deep`)
- **Gold light** shifts from `#E8B84B` → `#F5CC5A` (brighter, better visibility on dark backgrounds)
- **Terra** warms slightly from `#A0522D` → `#B85C30`
- Base hue families (green-teal, amber-gold, red-brown terra) are preserved

### Updated Shadows and Radii

```typescript
boxShadow: {
  card: '0 2px 16px rgba(44,62,53,0.06), 0 8px 32px rgba(44,62,53,0.04)',
  'card-hover': '0 8px 40px rgba(44,62,53,0.12), 0 20px 60px rgba(44,62,53,0.08)',
  modal: '0 24px 80px rgba(26,36,32,0.25)',
},
borderRadius: {
  btn: '6px',
  card: '12px',
  modal: '16px',
},
```

### Updated Spacing

```typescript
spacing: {
  section: '120px',       // was 100px — more breathing room
  'section-sm': '80px',  // was 64px
},
```

### Typography

Font families remain unchanged: Playfair Display (display), Lato (body), Space Mono (mono). The existing `clamp()`-based fluid scale (`display-xl` through `display-sm`) is preserved.

---

## 2. Admin Sidebar Visibility Fix

### Root Cause

After login, the redirect to `/admin` arrives before Supabase Auth has fully propagated the session cookie. `getCurrentAdminUser()` returns `null` on the first server render, causing `AdminLayout` to render `{children}` without `AdminShell`.

### Solution: Retry with Delay

```typescript
// app/admin/layout.tsx
import { AdminShell } from '@/components/admin/AdminShell';
import { getCurrentAdminUser } from '@/lib/auth/get-current-user';

export const dynamic = 'force-dynamic';

async function getAdminUserWithRetry() {
  const user = await getCurrentAdminUser();
  if (user) return user;

  // Auth propagation delay — retry once after 500ms
  await new Promise((resolve) => setTimeout(resolve, 500));
  return getCurrentAdminUser();
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUserWithRetry();

  if (!user) {
    // No valid admin_users row — render children (login page handles redirect)
    return <>{children}</>;
  }

  return <AdminShell role={user.role}>{children}</AdminShell>;
}
```

### Login Redirect Flow

The login page already redirects to `/admin` via `router.push('/admin')` after successful auth. The retry in the layout ensures the session is available by the time the layout renders.

### Error Case

If `getCurrentAdminUser` returns `null` after retry (no `admin_users` row for the `auth_user_id`), the layout renders children without AdminShell. The login page component detects this state and shows an error indicator.

---

## 3. Media Library Direct File Upload

### Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│  MediaAdmin.tsx  │────▶│  Supabase Storage │────▶│  media_library table │
│  (client comp)  │     │  (media bucket)   │     │  (database record)   │
└─────────────────┘     └──────────────────┘     └─────────────────────┘
        │                        │
        │  1. Validate file      │  2. Upload to bucket
        │  2. Track progress     │  3. Get public URL
        │  3. Create DB record   │
        ▼                        ▼
   Progress UI              Public URL returned
```

### Upload Flow

```typescript
// lib/media/upload.ts
import { createClient } from '@/lib/supabase/client';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export interface UploadResult {
  success: boolean;
  url?: string;
  filename: string;
  error?: string;
}

export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Invalid file type: ${file.type}. Allowed: JPEG, PNG, WebP, AVIF.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 10MB.`;
  }
  return null;
}

export async function uploadMediaFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  const error = validateFile(file);
  if (error) return { success: false, filename: file.name, error };

  const supabase = createClient();
  const timestamp = Date.now();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `media/${timestamp}_${safeName}`;

  // Upload with progress tracking via XMLHttpRequest wrapper
  const { data, error: uploadError } = await supabase.storage
    .from('media')
    .upload(path, file, {
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    return { success: false, filename: file.name, error: uploadError.message };
  }

  const { data: urlData } = supabase.storage.from('media').getPublicUrl(data.path);

  return {
    success: true,
    url: urlData.publicUrl,
    filename: file.name,
  };
}
```

### Progress Tracking

Supabase JS SDK v2 does not expose upload progress natively. For progress tracking, we use an XMLHttpRequest-based upload that reports progress events, then call the Supabase Storage REST API directly:

```typescript
// lib/media/upload-with-progress.ts
export function uploadWithProgress(
  file: File,
  path: string,
  bucketUrl: string,
  token: string,
  onProgress: (percent: number) => void
): Promise<{ error?: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve({});
      else resolve({ error: `Upload failed: ${xhr.statusText}` });
    });
    xhr.addEventListener('error', () => resolve({ error: 'Network error' }));
    xhr.open('POST', `${bucketUrl}/object/media/${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.send(file);
  });
}
```

### MediaAdmin Component Updates

The existing `MediaAdmin.tsx` gains:
- A drag-and-drop zone (`onDragOver`, `onDrop` handlers)
- A file input with `accept="image/jpeg,image/png,image/webp,image/avif"`
- Per-file progress bars during upload
- Metadata form (section tag, destination, alt text) editable before/after upload

### Database Record Creation

After successful upload, the component calls the existing `apiClient.saveMedia()` with:
```typescript
const item: MediaItem = {
  id: crypto.randomUUID(),
  filename: file.name,
  url: publicUrl,           // Supabase Storage public URL
  sourceType: 'upload',     // new source type
  altText: metadata.altText || file.name,
  sectionTag: metadata.sectionTag,
  destination: metadata.destination,
  isActive: true,
  sortOrder: items.length + 1,
  createdAt: new Date().toISOString(),
};
```

### Supabase Storage Bucket Configuration

The `media` bucket must be configured with:
- Public access enabled (for serving images via public URLs)
- File size limit: 10MB
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/avif`

---

## 4. Mega Menu Scrollable Dropdown

### Current State

The mega menu in `PublicNav.tsx` renders all packages per destination without height constraints. With many packages, the dropdown can overflow the viewport.

### Solution

Add a `max-h-[400px] overflow-y-auto` constraint to the package list container within each destination column, plus a scroll fade indicator.

### Desktop Mega Menu Structure

```typescript
// Inside the mega menu panel
<div className="grid grid-cols-3 gap-6 rounded-modal border border-white/10 bg-deep p-6 shadow-modal">
  {destinations.map((dest) => (
    <div key={dest.key} className="flex flex-col">
      {/* Destination header — always visible */}
      <Link href={`/destinations/${dest.slug}`} className="group flex items-center gap-3">
        {/* ... destination image and label ... */}
      </Link>
      {/* Scrollable package list */}
      <div className="relative mt-3">
        <div className="max-h-[400px] overflow-y-auto scrollbar-thin pr-2">
          {dest.packages.map((pkg) => (
            <Link key={pkg.id} href={`/tours/${pkg.slug}`} className="...">
              {pkg.name}
            </Link>
          ))}
        </div>
        {/* Scroll indicator — gradient fade at bottom */}
        {dest.packages.length > 6 && (
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-deep to-transparent" />
        )}
      </div>
    </div>
  ))}
</div>
```

### Mobile Accordion

The mobile drawer already uses an accordion for destinations. Packages within each accordion section get the same scroll constraint:

```typescript
<motion.div className="max-h-[300px] overflow-y-auto">
  {dest.packages.map((pkg) => (
    <Link key={pkg.id} href={`/tours/${pkg.slug}`} className="...">
      {pkg.name}
    </Link>
  ))}
</motion.div>
```

### Scroll Indicator Logic

A gradient fade overlay appears when:
1. The package list is scrollable (content height > container max-height)
2. The user has not scrolled to the bottom

This is implemented with a simple check on package count (> 6 items ≈ exceeds 400px) and optionally refined with a scroll event listener that hides the indicator at `scrollTop + clientHeight >= scrollHeight`.

---

## 5. Performance Batching — settingValue

### Current Problem

`PageShell` and `HomePage` make 15+ sequential `settingValue()` calls, each executing an individual Supabase query. This creates a waterfall of database round-trips.

### Solution: Batch Settings Function

```typescript
// lib/data.ts — new batch function
import { cache } from 'react';

export const getSettingsBatch = cache(async (keys: string[]): Promise<Record<string, string>> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', keys);

  if (error) throw new Error(`Failed to fetch settings batch: ${error.message}`);

  const result: Record<string, string> = {};
  for (const row of data ?? []) {
    result[row.key] = row.value;
  }
  return result;
});
```

### Updated PageShell

```typescript
export async function PageShell({ children }: { children: React.ReactNode }) {
  // Single batch for all navigation + footer settings
  const settingsKeys = [
    'himachal_hero_image_id', 'uttarakhand_hero_image_id', 'ladakh_hero_image_id',
    'footer_tagline', 'contact_phone', 'contact_email', 'contact_address',
    'contact_whatsapp', 'social_instagram', 'social_youtube',
  ];
  const settings = await getSettingsBatch(settingsKeys);

  const [himachalPkgs, uttarakhandPkgs, ladakhPkgs] = await Promise.all([
    packagesByDestination('himachal'),
    packagesByDestination('uttarakhand'),
    packagesByDestination('ladakh'),
  ]);

  // Resolve images in parallel using batch results
  const [himachalImg, uttarakhandImg, ladakhImg] = await Promise.all([
    resolveImageUrl(settings['himachal_hero_image_id']),
    resolveImageUrl(settings['uttarakhand_hero_image_id']),
    resolveImageUrl(settings['ladakh_hero_image_id']),
  ]);

  // ... rest of component using settings['key'] instead of await settingValue('key')
}
```

### Updated HomePage

```typescript
export default async function HomePage() {
  const homeSettingsKeys = [
    'urgency_enabled', 'urgency_deadline', 'hero_image_id',
    'hero_headline', 'hero_subheadline', 'urgency_headline',
    'urgency_subtext', 'urgency_cta_text', 'contact_whatsapp',
    'expert_photo_id', 'expert_name', 'expert_title',
    'himachal_hero_image_id', 'uttarakhand_hero_image_id', 'ladakh_hero_image_id',
  ];

  const [settings, packages, gallery, blogs, allTestimonials] = await Promise.all([
    getSettingsBatch(homeSettingsKeys),
    featuredPackages(),
    galleryImages(),
    latestBlogPosts(),
    testimonials(),
  ]);

  const urgencyEnabled = settings['urgency_enabled'] === 'true';
  const heroHeadline = settings['hero_headline'] || '';
  // ... etc
}
```

### Request-Scoped Caching

The `cache()` wrapper from React ensures that if `getSettingsBatch` is called with the same keys array reference within a single server request, it returns the memoized result without a second database call. Individual `settingValue` calls also benefit from wrapping with `cache()`:

```typescript
export const settingValue = cache(async (key: string, fallback = ''): Promise<string> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', key)
    .single();
  return data?.value ?? fallback;
});
```

### Query Budget

After batching, the homepage render uses at most 3 sequential round-trips:
1. **Settings batch** — all setting values in one `IN` query
2. **Navigation data** — `packagesByDestination` × 3 (parallelized)
3. **Content queries** — featured packages, gallery, blogs, testimonials (parallelized)

---

## 6. Lazy Loading — Homepage Sections

### Strategy

Sections 1–4 (Hero, Stats Bar, Destination Pillars, Featured Packages) render eagerly as they are above the fold. Sections 5–11 are wrapped in a `LazySection` client component that uses `IntersectionObserver`.

### LazySection Component

```typescript
// components/LazySection.tsx
'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

interface LazySectionProps {
  children: ReactNode;
  minHeight: number;       // approximate section height for placeholder
  rootMargin?: string;     // intersection threshold
}

export function LazySection({ children, minHeight, rootMargin = '200px' }: LazySectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  if (!visible) {
    return (
      <div ref={ref} style={{ minHeight }} className="animate-pulse bg-mist/50" />
    );
  }

  return <div ref={ref}>{children}</div>;
}
```

### Usage in HomePage

```typescript
// Sections 1-4 render directly (eager)
<section>{/* Hero */}</section>
<section>{/* Stats Bar */}</section>
<section>{/* Destination Pillars */}</section>
<section>{/* Featured Packages */}</section>

// Sections 5-11 wrapped in LazySection
<LazySection minHeight={400}>
  <section>{/* Urgency Banner */}</section>
</LazySection>
<LazySection minHeight={500}>
  <section>{/* Spiritual Treks */}</section>
</LazySection>
{/* ... etc */}
```

### Image Loading Strategy

- Hero image and first visible images (sections 1–4): `priority` prop on `<Image>` / `loading="eager"`
- All images in sections 5–11: `loading="lazy"` attribute
- The `ImageFrame` component accepts an optional `priority` prop that maps to Next.js Image priority

---

## 7. Responsive Breakpoint Strategy

### Breakpoint Scale

| Token | Width | Usage |
|-------|-------|-------|
| `sm` | 640px | Hide floating stats card, stack small elements |
| `md` | 768px | Grid collapse to single column, stack destination cards |
| `lg` | 1024px | Desktop nav visible, admin sidebar visible |
| `xl` | 1280px | Wide content layouts (3-col grids) |
| `2xl` | 1440px | Max content width constraint |

### Public Site Responsive Rules

- **< 640px (mobile)**: Single column, hidden stats card, full-width cards, mobile nav only
- **640px–767px (large mobile)**: Minor layout adjustments, 2-col where appropriate
- **768px–1023px (tablet)**: Grid collapses from multi-col to single/dual col, mobile nav still active
- **≥ 1024px (desktop)**: Full desktop nav, multi-column grids, mega menu enabled

### Admin Panel Responsive Rules

- **< 1024px**: Sidebar hidden, horizontal scrollable nav bar at top (already implemented in `AdminShell`)
- **≥ 1024px**: Fixed sidebar visible at 288px width (`w-72`)

### Implementation Pattern

All responsive behavior uses Tailwind's mobile-first approach:
```html
<!-- Example: destination cards -->
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
```

No custom media queries or JavaScript-based breakpoint detection. The `clamp()` values in typography handle fluid scaling between breakpoints automatically.

---

## Data Models

### MediaItem (updated)

```typescript
interface MediaItem {
  id: string;
  filename: string;
  url: string;
  sourceType: 'url' | 'upload';  // new: distinguishes URL-added vs uploaded
  altText: string;
  sectionTag: SectionTag;
  destination: Destination;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}
```

### UploadState (new — client-side)

```typescript
interface FileUploadState {
  file: File;
  progress: number;        // 0-100
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  resultUrl?: string;
}
```

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| File exceeds 10MB | Client-side rejection before upload, error toast with file name |
| Invalid file type | Client-side rejection, error message listing allowed types |
| Upload network failure | Error state on file item, retry button |
| Supabase Storage error | Display error message from Supabase, log to console |
| Settings batch query fails | Throw error (caught by Next.js error boundary), fallback to empty strings |
| Auth propagation delay | Retry once after 500ms, then render without AdminShell |
| IntersectionObserver unsupported | Fallback: render all sections eagerly (progressive enhancement) |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Light color variants meet contrast threshold

*For any* light color variant (teal-light, gold-light) defined in the design tokens, the WCAG contrast ratio against the `deep` background color (#1A2420) SHALL be at least 4.5:1.

**Validates: Requirements 1.2**

### Property 2: File size validation boundary

*For any* file submitted to the upload validator, if the file size exceeds 10MB (10,485,760 bytes) the validator SHALL return a rejection error, and if the file size is at or below 10MB with a valid MIME type the validator SHALL return null (no error).

**Validates: Requirements 5.6, 5.7**

### Property 3: Upload produces valid media record

*For any* valid image file (correct MIME type, size ≤ 10MB) that is successfully uploaded, the resulting media record SHALL contain a non-empty public URL starting with the Supabase Storage base URL, the original filename, and non-empty sectionTag and destination fields.

**Validates: Requirements 5.2, 5.3**

### Property 4: Scroll state transition at threshold

*For any* scroll position Y reported by the window scroll event, the PublicNav `scrolled` state SHALL be `true` if and only if Y > 80.

**Validates: Requirements 6.2**

### Property 5: Mega menu height constraint

*For any* destination with a package list whose rendered height exceeds 400px, the mega menu container SHALL apply a max-height of 400px and enable vertical overflow scrolling.

**Validates: Requirements 6.4**

### Property 6: Display typography uses fluid scaling

*For any* display-level fontSize token (display-xl, display-lg, display-md, display-sm) in the Tailwind configuration, the font-size value SHALL use `clamp()` syntax with three arguments (minimum, preferred, maximum).

**Validates: Requirements 7.5**

### Property 7: Batch settings retrieval

*For any* array of N distinct setting keys passed to `getSettingsBatch`, the function SHALL return a Record containing entries for all keys that exist in the database, using exactly one database query (single `IN` clause).

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 8: Request-scoped caching deduplicates queries

*For any* setting key requested multiple times within a single React server request, the `settingValue` function (wrapped with `cache()`) SHALL execute at most one database query for that key, returning the cached result for subsequent calls.

**Validates: Requirements 9.1, 9.2**

### Property 9: Lazy sections use intersection observer with placeholder

*For any* homepage section with index ≥ 5 (wrapped in `LazySection`), before the section enters the viewport, the component SHALL render a placeholder element with a `minHeight` style value > 0, and SHALL use an IntersectionObserver with `rootMargin` of '200px' to trigger rendering.

**Validates: Requirements 10.2, 10.3, 10.4**

### Property 10: Image loading attributes based on fold position

*For any* image rendered in homepage sections 1–4, the image SHALL have `priority` or `loading="eager"` set. *For any* image rendered in homepage sections 5–11, the image SHALL have `loading="lazy"` set.

**Validates: Requirements 10.5**
