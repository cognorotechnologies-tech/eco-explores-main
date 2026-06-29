import { AdminShell } from '@/components/admin/AdminShell';
import { getCurrentAdminUser } from '@/lib/auth/get-current-user';

export const dynamic = 'force-dynamic';

async function getAdminUserWithRetry() {
  const user = await getCurrentAdminUser();
  if (user) return user;

  // Auth propagation delay — retry once after 500ms
  await new Promise((resolve) => setTimeout(resolve, 500));
  return getCurrentAdminUser();
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUserWithRetry();

  if (!user) {
    return <>{children}</>;
  }

  return <AdminShell role={user.role}>{children}</AdminShell>;
}
