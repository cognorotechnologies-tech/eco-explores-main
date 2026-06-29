import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { AdminUser } from '@/lib/types';

export async function getCurrentAdminUser(): Promise<AdminUser | null> {
  // Use the session-aware client to verify the user is authenticated
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Use the admin client (service role) to bypass RLS for the admin_users lookup
  // This avoids RLS issues where the user's session token may not satisfy the policy
  const adminClient = createAdminClient();
  const { data } = await adminClient
    .from('admin_users')
    .select('*')
    .eq('auth_user_id', user.id)
    .eq('is_active', true)
    .single();

  if (!data) return null;

  return {
    id: data.id,
    authUserId: data.auth_user_id,
    name: data.name,
    email: data.email,
    role: data.role,
    isActive: data.is_active,
    createdAt: data.created_at,
  };
}
