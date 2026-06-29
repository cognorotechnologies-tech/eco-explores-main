# Requirements Document

## Introduction

This document specifies the requirements for upgrading the EcoExplores travel agency platform from its current development state (Next.js 14, no auth, static data fallbacks) to a production-grade, live deployment. The upgrade covers framework modernization, authentication and authorization, real-time features, SEO, notification integrations, booking infrastructure, content management, and lead management tooling.

## Glossary

- **Platform**: The EcoExplores Next.js web application comprising the public website and admin portal
- **Admin_Portal**: The protected `/admin` section of the Platform used by Owner and Employee users
- **Public_Site**: The customer-facing pages of the Platform (home, tours, destinations, blog, consultation, quote wizard)
- **Auth_System**: The Supabase Auth service handling user authentication via email/password
- **Owner**: An admin user with full access to all Admin_Portal features including team management
- **Employee**: An admin user with restricted access (cannot manage team members or critical settings)
- **Quote_Request**: A customer-submitted travel inquiry stored in the `quote_requests` table
- **Revalidation_Endpoint**: The `/api/admin/revalidate` API route that triggers ISR cache invalidation
- **Realtime_Service**: Supabase Realtime subscriptions delivering live database change events
- **Webhook_Dispatcher**: A server-side module that sends HTTP POST requests to external services (n8n, WATI, Brevo) when specific events occur
- **Cal_Widget**: The Cal.com embedded scheduling widget for booking consultation calls
- **Exit_Popup**: A modal overlay triggered when a visitor shows intent to leave a tour page
- **JSON_LD**: Schema.org structured data embedded as `<script type="application/ld+json">` in page HTML
- **Blog_Editor**: The admin interface for creating, editing, and publishing blog posts
- **Contact_Importer**: The admin tool for bulk-importing contacts from CSV files or Google Sheets

---

## Requirements

### Requirement 1: Framework Upgrade to Next.js 15 and React 19

**User Story:** As a developer, I want the Platform running on the latest stable Next.js and React versions, so that the application benefits from performance improvements, security patches, and long-term support.

#### Acceptance Criteria

1. THE Platform SHALL use Next.js version 15 (stable release, ≥15.0.0 and <16.0.0) as the application framework
2. THE Platform SHALL use React version 19 (stable release, ≥19.0.0 and <20.0.0) as the UI library
3. WHEN the Platform is built, THE build process SHALL complete the `next build` and `tsc --noEmit` commands without errors, type-check failures, or unresolved module warnings
4. THE Platform SHALL maintain all existing page routes (public pages, admin pages, and API routes present in the `app/` directory) and render them without runtime errors after the upgrade
5. WHEN async Server Components access request-scoped APIs (cookies, headers, params, searchParams), THE Platform SHALL await those calls as required by Next.js 15
6. IF a third-party dependency is incompatible with React 19, THEN THE Platform SHALL replace it with a compatible alternative or update it to a React 19-compatible version before the build is considered complete

---

### Requirement 2: Supabase Authentication Integration

**User Story:** As the business owner, I want a secure login system for the admin portal, so that only authorized team members can access business data.

#### Acceptance Criteria

1. THE Auth_System SHALL authenticate admin users via email and password credentials using Supabase Auth
2. THE Platform SHALL provide a login page at the `/admin/login` route with email and password input fields and a submit button
3. WHEN a user submits valid credentials on the login page, THE Auth_System SHALL create an authenticated session and redirect the user to the Admin_Portal dashboard within 3 seconds
4. WHEN a user submits invalid credentials, THE Auth_System SHALL display a generic error message indicating that the credentials are incorrect without revealing whether the email or password was the cause of failure
5. WHEN an unauthenticated user attempts to access any Admin_Portal route, THE Platform SHALL redirect the user to the login page and preserve the originally requested URL so that after successful login the user is redirected to that URL
6. THE Platform SHALL use Supabase SSR cookie-based session management with `@supabase/ssr` for server-side auth verification with sessions expiring after 7 days of inactivity
7. WHEN a user clicks the logout button, THE Auth_System SHALL destroy the session and redirect to the login page
8. IF a user submits 5 consecutive failed login attempts within a 15-minute window, THEN THE Auth_System SHALL temporarily lock the account for 15 minutes and display a message indicating the account is locked
9. IF an already-authenticated user navigates to the `/admin/login` route, THEN THE Platform SHALL redirect the user to the Admin_Portal dashboard
10. WHEN an authenticated session expires or becomes invalid, THE Platform SHALL redirect the user to the login page on the next Admin_Portal request

---

### Requirement 3: Role-Based Access Control

**User Story:** As the business owner, I want different permission levels for my team, so that employees can handle quotes without accessing sensitive business settings.

#### Acceptance Criteria

1. THE Admin_Portal SHALL enforce exactly two roles: Owner and Employee, corresponding to the `role` column values `'owner'` and `'employee'` in the `admin_users` table
2. THE Admin_Portal SHALL determine a user's role by matching the authenticated `auth.uid()` to the `auth_user_id` column in the `admin_users` table
3. WHILE a user is authenticated as an Employee, THE Admin_Portal SHALL hide the navigation entry for the team management page (`/admin/team`) and hide access to the settings pages containing WhatsApp API keys and webhook URLs (`/admin/settings`, `/admin/settings/whatsapp`)
4. WHILE a user is authenticated as an Owner, THE Admin_Portal SHALL grant access to all Admin_Portal pages including team management, settings, quotes, packages, media, and contacts
5. IF an Employee attempts to navigate directly to a restricted route (`/admin/team`, `/admin/settings`, or `/admin/settings/whatsapp`), THEN THE Admin_Portal SHALL display an access-denied message and redirect the user to `/admin` within 2 seconds
6. THE database RLS policies SHALL restrict Employee users from performing INSERT, UPDATE, or DELETE operations on `admin_users` table records while permitting SELECT access to their own record
7. IF an Employee sends an API request that would modify a restricted resource (team members or site settings), THEN THE Admin_Portal SHALL reject the request and return an error indicating insufficient permissions

---

### Requirement 4: Real-Time Quote Notifications

**User Story:** As an admin user, I want to see new quote requests appear instantly on the dashboard, so that I can respond to leads within minutes.

#### Acceptance Criteria

1. WHEN a new row is inserted into the `quote_requests` table, THE Realtime_Service SHALL push the event to all connected Admin_Portal clients within 5 seconds of the database insert
2. WHEN the Admin_Portal receives a new quote event, THE dashboard SHALL display a toast notification showing the customer name and destination, and the toast SHALL auto-dismiss after 8 seconds or when the user manually closes it
3. WHEN the Admin_Portal receives a new quote event, THE quotes list SHALL prepend the new entry without requiring a page refresh
4. WHILE an admin user is viewing the quotes page, THE Realtime_Service SHALL push UPDATE events from the `quote_requests` table so that status changes made by other team members appear within 5 seconds without a page refresh
5. IF the Realtime_Service connection drops, THEN THE Admin_Portal SHALL display a "Reconnecting..." indicator and attempt automatic reconnection using exponential backoff starting at 1 second, up to a maximum of 5 retry attempts
6. IF the Realtime_Service fails to reconnect after 5 attempts, THEN THE Admin_Portal SHALL display a persistent error indicator informing the user that live updates are unavailable and providing a manual refresh action

---

### Requirement 5: ISR Revalidation Wiring

**User Story:** As an admin user, I want public pages to reflect my content changes within seconds of saving, so that customers always see up-to-date information.

#### Acceptance Criteria

1. WHEN an admin user saves changes to a tour package, THE Admin_Portal SHALL call the Revalidation_Endpoint with the affected paths (`/`, `/tours/[slug]`, `/destinations/[destination]`) within 2 seconds of a successful save operation
2. WHEN an admin user saves changes to site settings, THE Admin_Portal SHALL call the Revalidation_Endpoint with the path `/` and any pages that render the modified setting (e.g., `/about` for about-section settings, `/contact` for contact settings)
3. WHEN an admin user publishes or updates a blog post, THE Admin_Portal SHALL call the Revalidation_Endpoint with paths (`/`, `/blog`, `/blog/[slug]`)
4. THE Revalidation_Endpoint SHALL verify that the request originates from an authenticated admin session before processing revalidation, and SHALL reject unauthenticated requests with an error response
5. WHEN revalidation completes successfully, THE Admin_Portal SHALL display a confirmation message listing the specific paths that were refreshed
6. IF the Revalidation_Endpoint is unreachable or returns an error, THEN THE Admin_Portal SHALL display an error message indicating that page refresh failed and that the content was saved but public pages may be stale
7. THE Revalidation_Endpoint SHALL accept a maximum of 10 paths per request and SHALL validate that each path is a non-empty string beginning with `/`

---

### Requirement 6: Exit Intent Popup on Tour Pages

**User Story:** As the business owner, I want to capture visitors who are about to leave a tour page, so that I can convert more browsers into leads.

#### Acceptance Criteria

1. WHEN a visitor moves the mouse cursor above the viewport boundary on a tour detail page (`/tours/[slug]`) and at least 10 seconds have elapsed since page load, THE Exit_Popup SHALL appear as a centered modal overlay with a semi-transparent backdrop
2. THE Exit_Popup SHALL display the current tour name, a short prompt asking if the visitor wants to learn more about the tour, and a WhatsApp CTA button linking to `https://wa.me/{contact_whatsapp}?text={message}` where the message includes the tour name
3. THE Exit_Popup SHALL include a visible close button in the top-right corner and SHALL dismiss when the visitor clicks the close button or clicks outside the modal on the backdrop
4. WHEN a visitor dismisses the Exit_Popup, THE Platform SHALL store a dismissal flag in sessionStorage and SHALL not show the Exit_Popup again on any tour page for the remainder of that browser session
5. THE Exit_Popup SHALL not appear on viewports with a width below 768px
6. THE Exit_Popup SHALL trap keyboard focus within the modal while open, be announced to screen readers as a dialog with an accessible label, and return focus to the previously focused element on dismissal
7. IF the `contact_whatsapp` site setting is not configured, THEN THE Exit_Popup SHALL not appear

---

### Requirement 7: SEO Structured Data on Tour Pages

**User Story:** As the business owner, I want search engines to display rich results for my tour packages, so that organic traffic and click-through rates increase.

#### Acceptance Criteria

1. THE Platform SHALL embed a JSON_LD script of type `TouristTrip` in the `<head>` of every tour detail page (`/tours/[slug]`)
2. THE JSON_LD SHALL include the following properties: name (the tour package name), description (the tour package description truncated to a maximum of 300 characters), touristType (mapped from the package category field), itinerary (as ItemList with one ListItem per itinerary day entry), offers (priceFrom as price, priceCurrency "INR", availability set to "https://schema.org/InStock" when the package isActive is true), provider (organization name "EcoExplores" with sameAs set to the site URL), and image (the resolved URL of the heroImageId)
3. WHEN a tour package has a `bestSeason` value that is a non-empty string, THE JSON_LD SHALL include a `temporalCoverage` property with the bestSeason value
4. IF the heroImageId does not resolve to a valid image URL, THEN THE JSON_LD SHALL omit the image property rather than outputting a null or empty value
5. THE JSON_LD output SHALL validate without errors against the Google Rich Results Test schema for TouristTrip
6. THE Platform SHALL embed a `BreadcrumbList` JSON_LD on tour detail pages with the navigation path: Home (`/`) > Destinations (`/destinations`) > [Destination Label] (`/destinations/[destination]`) > [Tour Name] (current page), where Destination Label is the human-readable destination name from the destinationLabels mapping
7. IF the tour package itinerary array is empty, THEN THE JSON_LD SHALL omit the itinerary property rather than including an empty ItemList

---

### Requirement 8: Team Management

**User Story:** As the business owner, I want to add and remove employees from the admin portal, so that I can control who has access to business operations.

#### Acceptance Criteria

1. WHILE a user is authenticated as an Owner, THE Admin_Portal team page SHALL display an "Add Employee" button
2. WHEN the Owner submits the Add Employee form with a name (1–100 characters), a valid email address, and a temporary password (minimum 8 characters), THE Auth_System SHALL create a new Supabase Auth user and insert a corresponding row in the `admin_users` table with role "employee" as an atomic operation, and display a success confirmation showing the new employee's name and email
3. WHEN the Owner clicks "Deactivate" on an employee row, THE Admin_Portal SHALL set `is_active` to false on the `admin_users` record and disable the corresponding Auth user account
4. IF the Owner attempts to add an employee with an email that already exists, THEN THE Admin_Portal SHALL display an error message indicating the email is already registered
5. THE Admin_Portal team page SHALL display each team member's name, email, role, and active status
6. WHEN an employee account is deactivated, THE Auth_System SHALL invalidate any active sessions for that user within 5 seconds
7. IF the Auth user creation succeeds but the `admin_users` table insert fails, THEN THE Auth_System SHALL roll back the created Auth user and THE Admin_Portal SHALL display an error message indicating the employee could not be added
8. IF the Owner attempts to deactivate their own account, THEN THE Admin_Portal SHALL prevent the action and display an error message indicating that self-deactivation is not permitted
9. WHEN the Owner clicks "Reactivate" on a deactivated employee row, THE Admin_Portal SHALL set `is_active` to true on the `admin_users` record and re-enable the corresponding Auth user account

---

### Requirement 9: Webhook Notifications on Quote Submission

**User Story:** As the business owner, I want to receive instant notifications on WhatsApp and email when a new quote is submitted, so that I never miss a lead.

#### Acceptance Criteria

1. WHEN a new Quote_Request is inserted into the database, THE Webhook_Dispatcher SHALL send an HTTP POST to the configured n8n webhook URL containing the quote details (name, phone, destination, travel month, group size) within 5 seconds of the insert completing
2. IF the n8n webhook URL is configured in site settings with an authorization secret, THEN THE Webhook_Dispatcher SHALL include an authorization header with the configured secret in the HTTP POST request
3. IF the webhook delivery fails (non-2xx response or timeout after 10 seconds), THEN THE Webhook_Dispatcher SHALL log the failure to the `activity_logs` table including the timestamp, target URL, and HTTP status code, and retry once after 30 seconds
4. IF the retry attempt also fails, THEN THE Webhook_Dispatcher SHALL log the final failure to the `activity_logs` table with a status of "failed_permanent" and not attempt further retries
5. THE Webhook_Dispatcher SHALL execute asynchronously so that the quote submission HTTP response to the customer is returned within 200 milliseconds of the database insert completing, independent of webhook delivery time
6. WHEN a WATI API endpoint is configured, THE Webhook_Dispatcher SHALL send a WhatsApp template message to the business owner's configured number containing the submitter name, phone number, destination, and travel month
7. WHEN a Brevo API key is configured, THE Webhook_Dispatcher SHALL send a transactional email notification to the configured admin email address containing the submitter name, phone number, destination, travel month, and group size
8. IF the WATI or Brevo delivery fails (non-2xx response or timeout after 10 seconds), THEN THE Webhook_Dispatcher SHALL log the failure to the `activity_logs` table and retry once after 30 seconds following the same retry logic as the n8n webhook

---

### Requirement 10: Cal.com Booking Widget Integration

**User Story:** As a potential customer, I want to book a free consultation call directly on the website, so that I can choose a convenient time slot without back-and-forth messaging.

#### Acceptance Criteria

1. THE consultation page (`/consultation`) SHALL embed the Cal_Widget inline within the booking section of the page layout
2. THE Cal_Widget SHALL load the Cal.com scheduling interface using the `CALCOM_EMBED_URL` environment variable as the embed source
3. WHEN a visitor completes a booking through the Cal_Widget, THE Platform SHALL insert a record into the `consultation_bookings` table containing the visitor's full name, phone number, email (if provided), the Cal.com booking identifier, and the scheduled time
4. IF the `CALCOM_EMBED_URL` environment variable is not configured or is empty, THEN THE consultation page SHALL display the existing lead capture form (name, phone, dream trip fields) in place of the Cal_Widget
5. THE Cal_Widget SHALL inherit the Platform's color scheme (forest green primary, gold accents) via Cal.com embed configuration options
6. IF the Cal_Widget fails to load within 10 seconds or returns a network error, THEN THE consultation page SHALL display the existing lead capture form and show a message indicating that the scheduling widget is temporarily unavailable

---

### Requirement 11: Blog Content Management

**User Story:** As the business owner, I want to create and edit blog posts from the admin portal, so that I can publish SEO content without developer assistance.

#### Acceptance Criteria

1. THE Admin_Portal SHALL provide a blog management page at `/admin/blog` listing all blog posts with title, status (published if `publishedAt` is set, draft otherwise), category, and published date, sorted by `publishedAt` descending with drafts listed first
2. WHEN an admin user clicks "New Post", THE Admin_Portal SHALL display a blog editor form with fields for: title (maximum 120 characters), slug (auto-generated from title, editable, maximum 200 characters), category (destination selector limited to himachal, uttarakhand, ladakh, or general), excerpt (maximum 300 characters), body (rich text or markdown), cover image (via Media Library Picker), and read time (string, e.g. "5 min read")
3. WHEN an admin user saves a blog post with a `publishedAt` value set, THE Admin_Portal SHALL call the Revalidation_Endpoint with paths `/blog` and `/blog/[slug]` where `[slug]` is the saved post's slug value
4. THE Blog_Editor SHALL auto-generate the slug from the title by converting to lowercase, trimming whitespace, replacing sequences of non-alphanumeric characters with a single hyphen, and removing leading or trailing hyphens
5. WHEN an admin user edits an existing blog post, THE Blog_Editor SHALL pre-populate all fields with the current values from the database
6. IF an admin user changes a published post's slug, THEN THE Blog_Editor SHALL display a warning indicating that existing links will break and require the user to confirm before saving
7. IF an admin user attempts to save a blog post with the title field empty, THEN THE Blog_Editor SHALL prevent the save and display a validation error indicating that title is required
8. WHEN an admin user saves a blog post without a `publishedAt` value, THE Admin_Portal SHALL save the post as a draft without calling the Revalidation_Endpoint

---

### Requirement 12: Contact Import

**User Story:** As the business owner, I want to import my existing contact lists into the platform, so that I can manage all leads in one place.

#### Acceptance Criteria

1. THE Admin_Portal contacts page SHALL provide an "Import Contacts" button
2. WHEN an admin user uploads a CSV file of 10 MB or less, THE Contact_Importer SHALL parse the file and display a column-mapping interface showing detected columns mapped to contact fields (name, phone, email, city, state, source, tags)
3. WHEN the admin user confirms the mapping, THE Contact_Importer SHALL insert the contacts into the `contacts` table, skipping rows where the phone number already exists in the database or appeared in a previous row within the same import file (first occurrence wins)
4. WHEN the import completes, THE Contact_Importer SHALL display a summary showing: total rows processed, successfully imported count, skipped duplicates count, and failed rows count
5. IF a CSV row is missing the required `name` or `phone` field, THEN THE Contact_Importer SHALL skip that row and include it in the failed rows count
6. IF the uploaded CSV file contains more than 5,000 rows, THEN THE Contact_Importer SHALL reject the file before processing and display an error message indicating the row limit has been exceeded
7. WHEN a Google Sheets URL is provided instead of a file upload, THE Contact_Importer SHALL fetch the sheet data via the Google Sheets API (using a configured service account) and proceed with the same column-mapping flow
8. IF the uploaded file is not valid CSV or the Google Sheets API request fails, THEN THE Contact_Importer SHALL display an error message indicating the cause of failure without inserting any rows
9. IF the uploaded file exceeds 10 MB, THEN THE Contact_Importer SHALL reject the upload and display an error message indicating the file size limit

---

### Requirement 13: Remove Local Seed Data Fallback

**User Story:** As a developer, I want the Platform to rely exclusively on Supabase for data, so that the application behaves identically in development and production.

#### Acceptance Criteria

1. THE Platform SHALL fetch all dynamic content (packages, settings, media, testimonials, blog posts) from Supabase on every server render
2. THE Platform SHALL not import or reference the local `seed-data.ts` file in any production code path
3. IF the Supabase connection fails during a server render, THEN THE Platform SHALL display a user-friendly error page rather than falling back to seed data
4. THE `lib/data.ts` module SHALL be refactored to query Supabase directly using the server client
5. WHEN the Platform is deployed, THE build process SHALL not bundle the seed data file into the production output

---

### Requirement 14: Production Environment and Deployment Configuration

**User Story:** As a developer, I want a clear deployment configuration, so that the Platform can be deployed to Hostinger with all environment variables and build settings correctly configured.

#### Acceptance Criteria

1. THE Platform SHALL provide a `.env.example` file in the project root listing all required environment variables (NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, CALCOM_EMBED_URL, N8N_WEBHOOK_URL, WATI_API_ENDPOINT, WATI_API_TOKEN, BREVO_API_KEY, MAUTIC_BASE_URL, NEXT_PUBLIC_PLAUSIBLE_DOMAIN) with a comment describing the purpose of each variable
2. THE Platform SHALL include a `next.config.mjs` configured for production with: image remote patterns for Supabase storage, security headers (Content-Security-Policy, X-Frame-Options set to DENY, Strict-Transport-Security with max-age of at least 31536000 seconds), and standalone output configuration
3. WHEN the Platform is built for production, THE build process SHALL generate optimized static pages for all unauthenticated routes (home, about, packages listing, contact) using ISR with a default revalidation period of 60 seconds
4. THE Platform SHALL configure Supabase storage CORS to allow requests only from the domain specified in the NEXT_PUBLIC_SITE_URL environment variable and from localhost:3000 for development
5. IF any required environment variable listed in `.env.example` is missing at build time, THEN THE build process SHALL exit with a non-zero status code and output an error message that lists each missing variable by name
6. IF the NEXT_PUBLIC_SITE_URL environment variable is not set at build time, THEN THE build process SHALL fail with an error message indicating that the production domain is required for CORS and metadata configuration
