# EcoExplores MVP

Local-first Next.js 14 MVP for the EcoExplores PRD v2.1.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Included

- Public site routes for home, destinations, tours, consultation, quote, blog, contact, privacy, and sitemap.
- Admin portal for dashboard, quotes, packages, media, settings, WhatsApp placeholder, team, and contacts.
- Local storage-backed quote, package, media, and settings workflows so the MVP is usable without credentials.
- Supabase migration at `supabase/migrations/202605110001_init_mvp.sql`.
- Integration stubs for WATI, Brevo, Cal.com, Mautic, n8n, and Plausible.

## Configure real services

Copy `.env.example` to `.env.local` and add credentials when ready. Until then, the app intentionally runs in stub mode.

For Supabase persistence, the server API routes require:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Run `supabase/migrations/202605110001_init_mvp.sql` in your Supabase project before enabling the env vars. The browser never receives the service role key; quote, package, media, settings, and contact reads/writes go through Next.js API routes.

If Supabase is not configured, the same UI automatically falls back to browser local storage so the MVP remains demoable.
