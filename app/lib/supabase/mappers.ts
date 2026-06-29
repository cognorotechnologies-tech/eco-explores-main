/**
 * Row mapping utilities (snake_case → camelCase) for Supabase database rows.
 *
 * Re-exports all mappers from the original lib/supabase-mappers.ts module
 * to consolidate under the lib/supabase/ module structure.
 */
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
} from '../supabase-mappers';
