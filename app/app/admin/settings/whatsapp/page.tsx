import { redirect } from 'next/navigation';
import { getCurrentAdminUser } from '@/lib/auth/get-current-user';
import { WhatsappSettings } from '@/components/admin/WhatsappSettings';

export default async function AdminWhatsappPage() {
  const user = await getCurrentAdminUser();
  if (!user || user.role !== 'owner') {
    redirect('/admin');
  }

  return <WhatsappSettings />;
}
