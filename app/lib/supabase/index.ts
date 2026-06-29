/**
 * Supabase client module — canonical import path for all Supabase clients.
 *
 * Usage:
 *   import { createClient } from '@/lib/supabase/browser';   // Client components
 *   import { createClient } from '@/lib/supabase/server';    // Server components & route handlers
 *   import { createMiddlewareClient } from '@/lib/supabase/middleware'; // Middleware
 *   import { createAdminClient } from '@/lib/supabase/admin'; // Service-role operations
 *   import { packageFromRow, ... } from '@/lib/supabase/mappers'; // Row mapping
 */

export { createClient as createBrowserClient } from './browser';
export { createMiddlewareClient } from './middleware';
export { createAdminClient } from './admin';

// Re-export mappers for convenience
export {
  validUuid,
  compact,
  mediaFromRow,
  mediaToRow,
  packageFromRow,
  packageToRow,
  quoteFromRow,
  quoteToRow,
  settingFromRow,
  settingToRow,
  contactFromRow,
} from './mappers';

// Note: server.ts createClient is async and should be imported directly:
//   import { createClient } from '@/lib/supabase/server';
// It's not re-exported here to avoid confusion with the sync browser client.
