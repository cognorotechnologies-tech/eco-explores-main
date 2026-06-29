# Graph Report - .  (2026-05-12)

## Corpus Check
- 176 files · ~85,045 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 618 nodes · 1196 edges · 38 communities (34 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]

## God Nodes (most connected - your core abstractions)
1. `createAdminClient()` - 25 edges
2. `getServerClient()` - 24 edges
3. `main()` - 24 edges
4. `getClient()` - 16 edges
5. `TourPackage` - 16 edges
6. `validUuid()` - 15 edges
7. `PageShell()` - 14 edges
8. `resolveImageUrl()` - 14 edges
9. `ImageFrame()` - 12 edges
10. `Destination` - 12 edges

## Surprising Connections (you probably didn't know these)
- `DELETE()` --calls--> `createAdminClient()`  [INFERRED]
  app/api/media/[id]/route.ts → lib/supabase/admin.ts
- `PATCH()` --calls--> `createAdminClient()`  [INFERRED]
  app/api/quotes/[id]/route.ts → lib/supabase/admin.ts
- `sitemap()` --calls--> `createAdminClient()`  [EXTRACTED]
  app/sitemap.ts → lib/supabase/admin.ts
- `AdminSettingsPage()` --calls--> `getCurrentAdminUser()`  [EXTRACTED]
  app/admin/settings/page.tsx → lib/auth/get-current-user.ts
- `AdminWhatsappPage()` --calls--> `getCurrentAdminUser()`  [EXTRACTED]
  app/admin/settings/whatsapp/page.tsx → lib/auth/get-current-user.ts

## Communities (38 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (63): metadata, destCards, HomePage(), metadata, whyCards, BlogPage(), metadata, CountdownTimer() (+55 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (53): BlogAdmin(), BlogEditor(), BlogEditorProps, CATEGORIES, slugify(), CONTACT_FIELDS, ContactField, ContactImporter() (+45 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (38): errorResponse(), getServerClient(), GET(), POST(), PUT(), GET(), DELETE(), PATCH() (+30 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (25): AdminShell(), AdminLayout(), getAdminUserWithRetry(), WhatsappSettings(), sitemap(), getCurrentAdminUser(), POST(), GET() (+17 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (26): AnalyticsProviderProps, lato, metadata, playfair, spaceMono, captureUTMParams(), getStoredUTM(), getStoredUTMRaw() (+18 more)

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (31): { createClient }, detect_category(), detect_destination(), detect_difficulty(), detectCategory(), detectDestination(), detectDifficulty(), dir (+23 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (23): AdminShellProps, links, ConfirmContext, ConfirmContextValue, ConfirmOptions, ConfirmProvider(), useConfirm(), ConsultationBooking (+15 more)

### Community 7 - "Community 7"
Cohesion: 0.11
Nodes (17): configArb, dataLayer, eventNameArb, plausibleMock, propsArb, trackEvent(), Window, TrackPageView() (+9 more)

### Community 8 - "Community 8"
Cohesion: 0.13
Nodes (12): LogoutButton(), RealtimeNotificationBadge(), ConnectionStatus, RealtimeQuoteEvent, useRealtimeQuotes(), UseRealtimeQuotesReturn, ALLOWED_TYPES, generateSafePath() (+4 more)

### Community 9 - "Community 9"
Cohesion: 0.12
Nodes (14): NavDestinationData, navLinks, Props, PublicNav(), cardHover, fadeIn, fadeUp, heroChild (+6 more)

### Community 10 - "Community 10"
Cohesion: 0.11
Nodes (16): answer, answerText, difficultyQA, durationQA, faq, inclusionsArb, inclusionsQA, mainEntity (+8 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (16): blogMetaDescription(), blogPostWithBodyFallbackArb, blogPostWithExcerptArb, desc1, desc2, descriptionArb, destinationArb, destinations (+8 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (15): breadcrumbItemsArb, charFrom(), { container }, hrefArb, jsonLd, labelArb, lastLink, lastSpan (+7 more)

### Community 13 - "Community 13"
Cohesion: 0.17
Nodes (11): isValidEmail(), domainLabel, emptyLocalPart, emptyOrWhitespace, multipleAt, noAtSymbol, noDotInDomain, shortTld (+3 more)

### Community 14 - "Community 14"
Cohesion: 0.17
Nodes (9): disabledSettingsArb, emptyHeadlineSettingsArb, headlineArb, offer, pastDeadlineSettingsArb, result, seller, SERVER_TIME (+1 more)

### Community 15 - "Community 15"
Cohesion: 0.17
Nodes (9): decoded, encodedTitle, encodedUrl, facebookHref, pageTitle, pageUrl, textPortion, uParam (+1 more)

### Community 16 - "Community 16"
Cohesion: 0.2
Nodes (10): afterProtocol, arbitraryPath, charFrom(), hashFragment, pathPortion, pathSegment, queryParams, result (+2 more)

### Community 17 - "Community 17"
Cohesion: 0.29
Nodes (6): computeAggregateRating(), emptyRatingsArb, nonEmptyRatingsArb, ratingArb, result, sum

### Community 18 - "Community 18"
Cohesion: 0.43
Nodes (4): nextConfig, OPTIONAL_ENV_VARS, REQUIRED_ENV_VARS, validateEnv()

### Community 19 - "Community 19"
Cohesion: 0.29
Nodes (5): dir, fs, mammoth, outDir, path

### Community 20 - "Community 20"
Cohesion: 0.29
Nodes (5): addr, geo, result, settingsArb, settingValueArb

### Community 21 - "Community 21"
Cohesion: 0.6
Nodes (3): config, middleware(), createMiddlewareClient()

### Community 22 - "Community 22"
Cohesion: 0.4
Nodes (3): blogs, { createClient }, supabase

### Community 23 - "Community 23"
Cohesion: 0.4
Nodes (3): { createClient }, images, supabase

### Community 24 - "Community 24"
Cohesion: 0.5
Nodes (3): anonClient, { createClient }, serviceClient

## Knowledge Gaps
- **222 isolated node(s):** `config`, `nextConfig`, `config`, `{ createClient }`, `serviceClient` (+217 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createAdminClient()` connect `Community 3` to `Community 0`, `Community 2`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Why does `TourPackage` connect `Community 1` to `Community 0`, `Community 2`, `Community 9`, `Community 10`, `Community 11`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `Destination` connect `Community 1` to `Community 0`, `Community 9`, `Community 10`, `Community 11`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createAdminClient()` (e.g. with `DELETE()` and `PATCH()`) actually correct?**
  _`createAdminClient()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `config`, `nextConfig`, `config` to the rest of the system?**
  _222 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._