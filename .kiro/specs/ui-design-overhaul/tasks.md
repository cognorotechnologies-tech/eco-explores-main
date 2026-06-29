# Implementation Plan: UI Design Overhaul

## Overview

This plan implements the EcoExplores UI/UX overhaul in dependency order: design tokens first (all visual components depend on them), then the admin sidebar bug fix, then performance optimizations (batching/caching), then new features (file upload, mega menu), and finally visual polish (responsive adjustments, lazy loading). All work targets the existing Next.js 15 + React 19 + Tailwind CSS 3.4 stack.

## Tasks

- [x] 1. Design Tokens — Update Tailwind Configuration
  - [x] 1.1 Update color palette in `tailwind.config.ts`
    - Replace existing color values with brighter variants: teal DEFAULT `#3D9B84`, teal-light `#6ECFB5`, gold DEFAULT `#D4A22E`, gold-light `#F5CC5A`, terra `#B85C30`
    - Preserve existing hue families (forest, mist, deep, trail, cream)
    - Ensure teal-light and gold-light provide ≥4.5:1 contrast ratio against `deep` (#1A2420)
    - _Requirements: 1.1, 1.2, 1.4_

  - [x] 1.2 Update box shadows, border radii, and spacing in `tailwind.config.ts`
    - Define `card`, `card-hover`, and `modal` shadow values with softer, layered elevations
    - Define `btn: 6px`, `card: 12px`, `modal: 16px` border radius tokens
    - Update spacing: `section: 120px`, `section-sm: 80px`
    - _Requirements: 2.2, 3.1, 3.2_

  - [ ]* 1.3 Write property tests for design tokens
    - **Property 1: Light color variants meet contrast threshold**
    - **Property 6: Display typography uses fluid scaling**
    - **Validates: Requirements 1.2, 7.5**

- [x] 2. Admin Sidebar Visibility Fix
  - [x] 2.1 Implement retry logic in `app/admin/layout.tsx`
    - Create `getAdminUserWithRetry()` function that calls `getCurrentAdminUser()`, and if null, waits 500ms then retries once
    - Add `export const dynamic = 'force-dynamic'` to prevent caching
    - If user is valid after retry, render `AdminShell`; if still null, render children without shell
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 2.2 Write unit tests for admin layout retry logic
    - Test that valid user on first call renders AdminShell immediately
    - Test that null first call + valid retry renders AdminShell after delay
    - Test that null after retry renders children without AdminShell (redirect case)
    - _Requirements: 4.1, 4.2, 4.3, 4.5_

- [x] 3. Checkpoint — Design tokens and admin fix
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Performance Optimization — Database Batching and Caching
  - [x] 4.1 Create `getSettingsBatch` function in `lib/data.ts`
    - Implement batch query using Supabase `.in('key', keys)` to fetch multiple settings in one round-trip
    - Wrap with React `cache()` for request-scoped deduplication
    - Return `Record<string, string>` mapping keys to values
    - _Requirements: 8.3, 9.1, 9.2_

  - [x] 4.2 Wrap existing `settingValue` function with `cache()` in `lib/data.ts`
    - Add React `cache()` wrapper to the existing `settingValue` function
    - Ensure repeated calls with the same key within a render pass hit the cache
    - _Requirements: 9.1, 9.2_

  - [x] 4.3 Refactor `components/PageShell.tsx` to use batched settings
    - Replace sequential `settingValue()` calls with a single `getSettingsBatch()` call
    - Define the settings keys array for navigation and footer data
    - Parallelize `packagesByDestination` calls with `Promise.all`
    - _Requirements: 8.1, 8.4_

  - [x] 4.4 Refactor `app/page.tsx` (HomePage) to use batched settings
    - Replace sequential `settingValue()` calls with `getSettingsBatch()`
    - Use `Promise.all` to parallelize settings batch, featured packages, gallery, blogs, and testimonials queries
    - Ensure homepage uses at most 3 sequential database round-trips
    - _Requirements: 8.2, 8.4_

  - [ ]* 4.5 Write property tests for batch settings
    - **Property 7: Batch settings retrieval**
    - **Property 8: Request-scoped caching deduplicates queries**
    - **Validates: Requirements 8.1, 8.2, 8.3, 9.1, 9.2**

- [x] 5. Checkpoint — Performance optimizations
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Media Library Direct File Upload
  - [x] 6.1 Create upload utility module `lib/media/upload.ts`
    - Implement `validateFile()` function checking MIME type (JPEG, PNG, WebP, AVIF) and size (≤10MB)
    - Implement `uploadMediaFile()` function that uploads to Supabase Storage `media` bucket
    - Generate safe file paths with timestamp prefix and sanitized filename
    - Return `UploadResult` with success status, public URL, filename, and optional error
    - _Requirements: 5.1, 5.2, 5.6, 5.7_

  - [x] 6.2 Create progress-tracking upload helper `lib/media/upload-with-progress.ts`
    - Implement XMLHttpRequest-based upload that reports progress events via callback
    - Call Supabase Storage REST API directly for progress visibility
    - Handle network errors and non-2xx responses
    - _Requirements: 5.4, 5.5_

  - [x] 6.3 Update `components/admin/MediaAdmin.tsx` with upload UI
    - Add drag-and-drop zone with `onDragOver`, `onDrop` handlers
    - Add file input with `accept="image/jpeg,image/png,image/webp,image/avif"`
    - Display per-file progress bars during upload using `FileUploadState`
    - Show error messages for rejected/failed files
    - Add metadata form (section tag, destination, alt text) editable before/after upload
    - Create database record via `apiClient.saveMedia()` after successful upload with `sourceType: 'upload'`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.8, 5.9_

  - [ ]* 6.4 Write property tests for file upload validation
    - **Property 2: File size validation boundary**
    - **Property 3: Upload produces valid media record**
    - **Validates: Requirements 5.2, 5.3, 5.6, 5.7**

- [x] 7. Fixed Header with Scrollable Mega Menu
  - [x] 7.1 Update `components/PublicNav.tsx` — scrollable package dropdown
    - Add `max-h-[400px] overflow-y-auto` to package list containers within each destination column
    - Add gradient fade scroll indicator when package count > 6
    - Optionally refine indicator visibility with scroll event listener (hide at bottom)
    - _Requirements: 6.3, 6.4, 6.5_

  - [x] 7.2 Update `components/PublicNav.tsx` — fixed header scroll behavior
    - Ensure header remains fixed at top with `fixed top-0` positioning
    - Add scroll listener that sets `scrolled` state when `window.scrollY > 80`
    - Apply solid background with backdrop blur when scrolled (`bg-deep/95 backdrop-blur-md`)
    - _Requirements: 6.1, 6.2_

  - [x] 7.3 Update `components/PublicNav.tsx` — mobile accordion scroll
    - Add `max-h-[300px] overflow-y-auto` to package lists within mobile accordion sections
    - Ensure mobile drawer displays destinations in scrollable accordion
    - _Requirements: 6.6_

  - [ ]* 7.4 Write property tests for scroll behavior and mega menu
    - **Property 4: Scroll state transition at threshold**
    - **Property 5: Mega menu height constraint**
    - **Validates: Requirements 6.2, 6.4**

- [x] 8. Checkpoint — Features complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Responsive Design Polish
  - [x] 9.1 Apply responsive grid patterns across public pages
    - Ensure all card grids use `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` pattern
    - Stack destination pillar cards vertically at full width below 768px
    - Hide floating stats card below 640px with `hidden sm:block`
    - Verify no horizontal overflow at 320px, 768px, 1024px, 1440px viewports
    - _Requirements: 7.1, 7.2, 7.4, 7.6_

  - [x] 9.2 Ensure PublicNav breakpoint behavior
    - Hide desktop navigation below 1024px (`hidden lg:flex`)
    - Show mobile menu trigger below 1024px (`lg:hidden`)
    - _Requirements: 7.3_

  - [x] 9.3 Ensure admin panel responsive fallback
    - Verify horizontal scrollable nav bar renders on viewports below 1024px in AdminShell
    - _Requirements: 7.7_

- [x] 10. Lazy Loading — Homepage Sections
  - [x] 10.1 Create `components/LazySection.tsx` client component
    - Implement IntersectionObserver-based lazy rendering with `rootMargin: '200px'`
    - Render placeholder with configurable `minHeight` and pulse animation before visible
    - Disconnect observer after first intersection
    - _Requirements: 10.2, 10.3, 10.4_

  - [x] 10.2 Wrap homepage sections 5–11 in LazySection in `app/page.tsx`
    - Keep sections 1–4 (Hero, Stats Bar, Destination Pillars, Featured Packages) eager
    - Wrap Urgency Banner, Spiritual Treks, Consultation, Why EcoExplores, Gallery, Testimonials, Blog Preview in `<LazySection>`
    - Set appropriate `minHeight` values per section to prevent layout shift
    - _Requirements: 10.1, 10.2_

  - [x] 10.3 Apply image loading attributes in `app/page.tsx`
    - Set `priority` on hero image and first visible images in sections 1–4
    - Set `loading="lazy"` on all images in sections 5–11
    - _Requirements: 10.5_

  - [ ]* 10.4 Write property tests for lazy loading
    - **Property 9: Lazy sections use intersection observer with placeholder**
    - **Property 10: Image loading attributes based on fold position**
    - **Validates: Requirements 10.2, 10.3, 10.4, 10.5**

- [x] 11. Visual Consistency Pass
  - [x] 11.1 Apply consistent component styling across public pages
    - Ensure all buttons use `btn-primary`, `btn-secondary`, `btn-light`, `btn-ghost` classes
    - Ensure hover transitions on interactive cards use 300ms duration
    - Verify `eyebrow` class pattern used for section labels on homepage
    - Verify existing Framer Motion variants (`fadeIn`, `fadeUp`, `megaMenu`, `slideRight`) are used without new animation libraries
    - _Requirements: 3.3, 3.4, 3.5, 2.3, 2.4_

- [x] 12. Final Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation after each major phase
- Property tests validate universal correctness properties from the design document
- The dependency order ensures no task references tokens/utilities that haven't been created yet
- All code uses TypeScript within the existing Next.js 15 + React 19 + Tailwind CSS 3.4 stack

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "2.1"] },
    { "id": 3, "tasks": ["2.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4"] },
    { "id": 5, "tasks": ["4.5", "6.1"] },
    { "id": 6, "tasks": ["6.2", "6.3"] },
    { "id": 7, "tasks": ["6.4", "7.1", "7.2"] },
    { "id": 8, "tasks": ["7.3", "7.4", "9.1"] },
    { "id": 9, "tasks": ["9.2", "9.3", "10.1"] },
    { "id": 10, "tasks": ["10.2", "10.3"] },
    { "id": 11, "tasks": ["10.4", "11.1"] }
  ]
}
```
