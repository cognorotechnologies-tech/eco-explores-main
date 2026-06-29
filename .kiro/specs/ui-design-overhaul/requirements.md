# Requirements Document

## Introduction

This specification covers a comprehensive UI/UX overhaul of the EcoExplores travel platform. The scope includes: refreshing the public-facing visual design to achieve a world-class travel website aesthetic, fixing the admin sidebar visibility bug after login, adding direct file upload capability to the media library, implementing a fixed header with scrollable package dropdown, ensuring full responsiveness across all devices, and optimizing frontend and data-layer performance.

## Glossary

- **Public_Site**: The customer-facing Next.js pages including homepage, destination pages, tour detail pages, blog, consultation, and contact pages.
- **Admin_Panel**: The authenticated admin interface at `/admin/*` providing content management, media library, blog CMS, quote management, and settings.
- **AdminShell**: The React component (`components/admin/AdminShell.tsx`) that renders the admin sidebar navigation and wraps admin page content.
- **Admin_Layout**: The Next.js server component (`app/admin/layout.tsx`) that calls `getCurrentAdminUser()` and conditionally renders AdminShell.
- **getCurrentAdminUser**: The server-side authentication function (`lib/auth/get-current-user.ts`) that retrieves the current admin user from Supabase Auth and the `admin_users` table.
- **PublicNav**: The client-side navigation component providing the fixed header, mega menu, and mobile drawer.
- **Mega_Menu**: The desktop dropdown panel within PublicNav that displays destination regions and their associated tour packages.
- **Media_Library**: The admin media management interface (`components/admin/MediaAdmin.tsx`) for uploading, organizing, and managing images.
- **Supabase_Storage**: The Supabase file storage service used for hosting uploaded media assets.
- **PageShell**: The server component wrapping all public pages with navigation, footer, and WhatsApp float.
- **Design_Tokens**: The Tailwind CSS theme configuration values (colors, fonts, spacing, shadows) defined in `tailwind.config.ts`.
- **Color_Palette**: The set of brand colors — Forest (#2C3E35), Teal (#3D8B78), Gold (#C9952A), Terra (#A0522D), plus derived light variants.
- **settingValue**: The data-fetching function that retrieves site configuration values from the database, called multiple times per page render.
- **Lazy_Loading**: The technique of deferring the loading of below-the-fold content until the user scrolls near it.
- **Batch_Query**: A single database call that retrieves multiple setting values at once, replacing sequential individual calls.

## Requirements

### Requirement 1: Visual Design Refresh — Color Palette

**User Story:** As a site visitor, I want the website to feel vibrant and premium, so that I trust EcoExplores as a world-class travel brand.

#### Acceptance Criteria

1. THE Design_Tokens SHALL define brighter, more vibrant variants of the existing Color_Palette while maintaining the eco-travel identity (Forest, Teal, Gold, Terra base hues).
2. THE Design_Tokens SHALL include updated light variants for Teal and Gold that provide stronger contrast against dark backgrounds.
3. THE Public_Site SHALL apply the updated Color_Palette consistently across all pages without introducing new hue families.
4. WHEN a page is rendered, THE Public_Site SHALL use the updated Design_Tokens from `tailwind.config.ts` as the single source of truth for all color values.

### Requirement 2: Visual Design Refresh — Typography and Spacing

**User Story:** As a site visitor, I want clear visual hierarchy and generous whitespace, so that content is easy to scan and feels premium.

#### Acceptance Criteria

1. THE Design_Tokens SHALL retain Playfair Display, Lato, and Space Mono as the font families for display, body, and mono text respectively.
2. THE Design_Tokens SHALL define refined spacing values that increase visual breathing room between sections on desktop viewports.
3. THE Public_Site SHALL apply consistent heading sizes using the existing `display-xl`, `display-lg`, `display-md`, `display-sm` scale across all pages.
4. THE Public_Site SHALL use the `eyebrow` class pattern for section labels consistently across all homepage sections.

### Requirement 3: Visual Design Refresh — Component Polish

**User Story:** As a site visitor, I want polished cards, buttons, and interactive elements, so that the site feels modern and engaging.

#### Acceptance Criteria

1. THE Design_Tokens SHALL define updated `boxShadow` values that produce softer, more layered card elevations.
2. THE Design_Tokens SHALL define updated `borderRadius` values that produce slightly more rounded corners for cards and modals.
3. WHEN a user hovers over an interactive card, THE Public_Site SHALL display a smooth elevation transition within 300ms.
4. THE Public_Site SHALL apply consistent button styling using `btn-primary`, `btn-secondary`, `btn-light`, and `btn-ghost` utility classes across all pages.
5. WHEN a page includes Framer Motion animations, THE Public_Site SHALL use the existing animation variants (`fadeIn`, `fadeUp`, `megaMenu`, `slideRight`) without introducing new animation libraries.

### Requirement 4: Admin Sidebar Visibility Fix

**User Story:** As an admin user, I want the sidebar navigation to appear immediately after login, so that I can access admin features without refreshing the page.

#### Acceptance Criteria

1. WHEN an admin user successfully authenticates, THE Admin_Layout SHALL retrieve a valid user object from getCurrentAdminUser within the same request cycle.
2. WHEN getCurrentAdminUser returns a valid user object, THE Admin_Layout SHALL render the AdminShell component with the sidebar visible.
3. IF getCurrentAdminUser returns null for an authenticated session, THEN THE Admin_Layout SHALL retry the user lookup once after a short delay to account for Supabase Auth propagation timing.
4. WHEN the admin login page redirects to `/admin`, THE Admin_Panel SHALL display the sidebar navigation without requiring a manual page refresh.
5. IF the `admin_users` table row does not exist for the authenticated `auth_user_id`, THEN THE Admin_Panel SHALL redirect to the login page with an error indicator.

### Requirement 5: Media Library Direct File Upload

**User Story:** As an admin user, I want to upload images directly from my computer, so that I do not need to host images externally and paste URLs manually.

#### Acceptance Criteria

1. THE Media_Library SHALL display a file upload control that accepts image files (JPEG, PNG, WebP, AVIF) from the user's local filesystem.
2. WHEN a user selects one or more image files, THE Media_Library SHALL upload each file to Supabase_Storage in the designated media bucket.
3. WHEN a file upload completes successfully, THE Media_Library SHALL create a corresponding media record in the database with the Supabase_Storage public URL, filename, and metadata.
4. WHILE a file upload is in progress, THE Media_Library SHALL display a progress indicator showing upload percentage for each file.
5. IF a file upload fails, THEN THE Media_Library SHALL display an error message identifying the failed file and the reason for failure.
6. THE Media_Library SHALL enforce a maximum file size of 10MB per image.
7. IF a selected file exceeds the maximum file size, THEN THE Media_Library SHALL reject the file before upload and display a size-limit error message.
8. THE Media_Library SHALL support drag-and-drop file selection in addition to the file picker button.
9. WHEN a file is uploaded, THE Media_Library SHALL allow the user to specify section tag, destination, and alt text metadata before or after upload.

### Requirement 6: Fixed Header with Scrollable Package Dropdown

**User Story:** As a site visitor, I want the navigation to stay visible as I scroll and to browse all packages in a dropdown without overflow, so that I can navigate efficiently on any page.

#### Acceptance Criteria

1. THE PublicNav SHALL remain fixed at the top of the viewport during page scroll on all public pages.
2. WHEN the user scrolls past 80px, THE PublicNav SHALL transition to a solid background with backdrop blur to maintain readability over page content.
3. WHEN the user hovers over the Destinations trigger in the Mega_Menu, THE Mega_Menu SHALL display all destination regions with their associated packages.
4. WHILE the Mega_Menu is open, THE Mega_Menu SHALL constrain its package list height to a maximum of 400px and enable vertical scrolling when content exceeds that height.
5. THE Mega_Menu SHALL display a visible scroll indicator when the package list is scrollable and not fully scrolled.
6. WHEN the user opens the mobile navigation drawer, THE PublicNav SHALL display destination packages in a scrollable accordion section.

### Requirement 7: Full Responsiveness

**User Story:** As a site visitor on any device, I want the website to adapt gracefully to my screen size, so that I have a complete experience on mobile, tablet, and desktop.

#### Acceptance Criteria

1. THE Public_Site SHALL render correctly at viewport widths of 320px, 768px, 1024px, and 1440px without horizontal overflow.
2. THE Public_Site SHALL use responsive grid layouts that collapse from multi-column to single-column at the `md` breakpoint (768px).
3. WHEN the viewport width is below 1024px, THE PublicNav SHALL hide the desktop navigation and display the mobile menu trigger.
4. WHEN the viewport width is below 768px, THE Public_Site SHALL stack destination pillar cards vertically at full width.
5. THE Public_Site SHALL use fluid typography via `clamp()` values for all display-level headings to scale between mobile and desktop sizes.
6. WHEN the viewport width is below 640px, THE Public_Site SHALL hide the floating stats card on the hero section.
7. THE Admin_Panel SHALL provide a horizontal scrollable navigation bar on viewports below 1024px as a fallback for the hidden sidebar.

### Requirement 8: Performance Optimization — Database Batching

**User Story:** As a site visitor, I want pages to load quickly, so that I do not abandon the site due to slow rendering.

#### Acceptance Criteria

1. THE PageShell SHALL retrieve all required setting values in a single Batch_Query instead of sequential individual settingValue calls.
2. THE HomePage SHALL retrieve all required setting values in a single Batch_Query instead of sequential individual settingValue calls.
3. WHEN a page requires multiple setting values, THE settingValue function SHALL support a batch mode that accepts an array of keys and returns all values in one database round-trip.
4. THE Public_Site SHALL complete all database queries for the homepage within 3 sequential round-trips (navigation data, settings batch, content queries).

### Requirement 9: Performance Optimization — Caching

**User Story:** As a returning visitor, I want previously loaded data to serve instantly, so that navigation between pages feels snappy.

#### Acceptance Criteria

1. THE settingValue function SHALL cache retrieved values in memory for the duration of a single server request using React's `cache()` wrapper.
2. WHEN the same setting key is requested multiple times within a single render pass, THE settingValue function SHALL return the cached value without an additional database call.
3. THE Public_Site SHALL apply Next.js `revalidate` configuration to static content pages (destinations, tour details) with a revalidation interval appropriate for content that changes infrequently.

### Requirement 10: Performance Optimization — Lazy Loading

**User Story:** As a site visitor on a slow connection, I want above-the-fold content to appear first, so that I can start reading while the rest loads.

#### Acceptance Criteria

1. THE HomePage SHALL eagerly load sections 1 through 4 (Hero, Stats Bar, Destination Pillars, Featured Packages) on initial render.
2. THE HomePage SHALL lazy-load sections 5 through 11 (Urgency Banner, Spiritual Treks, Consultation, Why EcoExplores, Gallery, Testimonials, Blog Preview) using intersection-based loading.
3. WHILE a lazy-loaded section is loading, THE HomePage SHALL display a lightweight placeholder that matches the section's approximate height to prevent layout shift.
4. WHEN a lazy-loaded section enters the viewport within a 200px threshold, THE HomePage SHALL begin rendering that section's content.
5. THE Public_Site SHALL apply `loading="lazy"` to all images below the fold and `priority` to the hero image and first visible images only.
