import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentAdminUser } from '@/lib/auth/get-current-user';
import { SettingsAdmin } from '@/components/admin/SettingsAdmin';

export default async function AdminSettingsPage() {
  const user = await getCurrentAdminUser();
  if (!user || user.role !== 'owner') {
    redirect('/admin');
  }

  return (
    <>
      <div className="mb-6 flex justify-end">
        <Link href="/admin/settings/whatsapp" className="btn-secondary">WhatsApp Settings</Link>
      </div>
      <SettingsAdmin />
    </>
  );
}
