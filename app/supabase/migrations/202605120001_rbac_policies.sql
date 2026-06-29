-- Migration: Role-Based Access Control Policies
-- Requirements: 3.6, 3.7
-- Restricts admin_users table so only Owners can manage records,
-- and restricts site_settings so only Owners can modify them.

-- =============================================================
-- admin_users: Drop overly permissive policy
-- =============================================================
DROP POLICY IF EXISTS "Authenticated users can manage admin data" ON public.admin_users;

-- Owners can manage all admin users (SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "Owners can manage all admin users"
ON public.admin_users FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.admin_users au WHERE au.auth_user_id = auth.uid() AND au.role = 'owner')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_users au WHERE au.auth_user_id = auth.uid() AND au.role = 'owner')
);

-- All authenticated users can read their own admin record
CREATE POLICY "Users can read own admin record"
ON public.admin_users FOR SELECT TO authenticated
USING (auth_user_id = auth.uid());

-- =============================================================
-- site_settings: Drop overly permissive policy
-- =============================================================
DROP POLICY IF EXISTS "Authenticated users can manage settings" ON public.site_settings;

-- Only owners can modify settings (INSERT, UPDATE, DELETE)
CREATE POLICY "Owners can manage settings"
ON public.site_settings FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.admin_users au WHERE au.auth_user_id = auth.uid() AND au.role = 'owner')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_users au WHERE au.auth_user_id = auth.uid() AND au.role = 'owner')
);

-- All authenticated users can read settings (needed for admin UI rendering)
CREATE POLICY "Authenticated users can read settings"
ON public.site_settings FOR SELECT TO authenticated
USING (true);
