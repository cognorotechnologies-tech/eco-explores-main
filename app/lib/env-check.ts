/**
 * Build-time environment variable validation.
 *
 * This module is imported by next.config.mjs so it runs during `next build`.
 * In production (NODE_ENV=production) it enforces that all required env vars
 * are present and exits with a non-zero status if any are missing.
 * In development it only warns about optional vars.
 */

const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_SITE_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
] as const;

const OPTIONAL_ENV_VARS = [
  'CALCOM_EMBED_URL',
  'N8N_WEBHOOK_URL',
  'WATI_API_ENDPOINT',
  'WATI_API_TOKEN',
  'BREVO_API_KEY',
  'MAUTIC_BASE_URL',
  'NEXT_PUBLIC_PLAUSIBLE_DOMAIN',
] as const;

export function validateEnv(): void {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    // In development, only warn about optional vars
    const missingOptional = OPTIONAL_ENV_VARS.filter(
      (key) => !process.env[key]
    );
    if (missingOptional.length > 0) {
      console.warn(
        `\n⚠️  Optional environment variables not set (features may be disabled):\n` +
          missingOptional.map((v) => `   - ${v}`).join('\n') +
          '\n'
      );
    }
    return;
  }

  // Production: enforce required vars
  const missingRequired = REQUIRED_ENV_VARS.filter(
    (key) => !process.env[key]
  );

  if (missingRequired.length > 0) {
    console.error(
      `\n❌ Build failed: Missing required environment variables:\n` +
        missingRequired.map((v) => `   - ${v}`).join('\n') +
        '\n'
    );

    // Specifically call out NEXT_PUBLIC_SITE_URL
    if (!process.env.NEXT_PUBLIC_SITE_URL) {
      console.error(
        `   NEXT_PUBLIC_SITE_URL is required for CORS and metadata configuration.\n`
      );
    }

    process.exit(1);
  }

  // Production: warn about optional vars
  const missingOptional = OPTIONAL_ENV_VARS.filter(
    (key) => !process.env[key]
  );
  if (missingOptional.length > 0) {
    console.warn(
      `\n⚠️  Optional environment variables not set (features may be disabled):\n` +
        missingOptional.map((v) => `   - ${v}`).join('\n') +
        '\n'
    );
  }

  console.log('✅ All required environment variables are set.\n');
}
