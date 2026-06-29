# Supabase Storage CORS Configuration

## Overview

Supabase Storage CORS must be configured to allow requests from the production domain (`NEXT_PUBLIC_SITE_URL`) and `localhost:3000` for local development. This is a **dashboard-only** setting — it cannot be configured via code or migrations.

## Required Configuration

| Setting | Value |
|---------|-------|
| Allowed Origins | `https://ecoexplores.com`, `http://localhost:3000` |
| Allowed Methods | `GET`, `POST`, `PUT`, `DELETE` |
| Allowed Headers | `*` |
| Max Age (seconds) | `3600` |

## Setup Steps

1. Open the [Supabase Dashboard](https://supabase.com/dashboard)
2. Select the EcoExplores project
3. Navigate to **Storage** in the left sidebar
4. Click **Settings** (or the gear icon)
5. Under **CORS Configuration**, add the following origins:
   - `https://ecoexplores.com` (production domain from `NEXT_PUBLIC_SITE_URL`)
   - `http://localhost:3000` (local development)
6. Set allowed methods to: `GET`, `POST`, `PUT`, `DELETE`
7. Set allowed headers to: `*`
8. Set max age to: `3600` seconds
9. Save the configuration

## Reference File

The exact configuration values are also stored in [`storage-cors.json`](./storage-cors.json) for reference.

## Notes

- Update the production origin if `NEXT_PUBLIC_SITE_URL` changes (e.g., custom domain or staging environment)
- Do **not** use wildcard (`*`) for allowed origins in production — always specify exact domains
- The `maxAgeSeconds` value of 3600 (1 hour) means browsers will cache the CORS preflight response for up to 1 hour before re-checking
