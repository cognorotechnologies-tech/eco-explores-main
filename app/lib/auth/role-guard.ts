import type { AdminRole } from '@/lib/types';

export const RESTRICTED_ROUTES: string[] = [
  '/admin/team',
  '/admin/settings',
  '/admin/settings/whatsapp',
];

export function canAccess(role: AdminRole, pathname: string): boolean {
  if (role === 'owner') return true;
  return !RESTRICTED_ROUTES.some((r) => pathname.startsWith(r));
}
