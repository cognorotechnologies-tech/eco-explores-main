import { redirect } from 'next/navigation';
import { getCurrentAdminUser } from '@/lib/auth/get-current-user';
import { TeamAdmin } from '@/components/admin/TeamAdmin';

export default async function AdminTeamPage() {
  const user = await getCurrentAdminUser();
  if (!user || user.role !== 'owner') {
    redirect('/admin');
  }

  return <TeamAdmin />;
}
