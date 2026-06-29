import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * PATCH /api/admin/team/[id]
 * Deactivate or reactivate a team member.
 * Requires authenticated Owner role.
 * Prevents self-deactivation.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetId } = await params;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify caller is an Owner
    const adminClient = createAdminClient();
    const { data: callerRecord } = await adminClient
      .from('admin_users')
      .select('id, auth_user_id, role')
      .eq('auth_user_id', user.id)
      .single();

    if (!callerRecord || callerRecord.role !== 'owner') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const { action } = body as { action?: string };

    if (action !== 'deactivate' && action !== 'reactivate') {
      return NextResponse.json(
        { error: 'Invalid action. Must be "deactivate" or "reactivate".' },
        { status: 400 }
      );
    }

    // Fetch the target team member
    const { data: targetMember, error: fetchError } = await adminClient
      .from('admin_users')
      .select('id, auth_user_id, role, name')
      .eq('id', targetId)
      .single();

    if (fetchError || !targetMember) {
      return NextResponse.json({ error: 'Team member not found' }, { status: 404 });
    }

    // Prevent self-deactivation
    if (action === 'deactivate' && targetMember.auth_user_id === user.id) {
      return NextResponse.json(
        { error: 'Self-deactivation is not permitted' },
        { status: 400 }
      );
    }

    if (action === 'deactivate') {
      // Set is_active = false in admin_users
      const { error: updateError } = await adminClient
        .from('admin_users')
        .update({ is_active: false })
        .eq('id', targetId);

      if (updateError) {
        return NextResponse.json({ error: 'Failed to deactivate employee' }, { status: 500 });
      }

      // Ban the Auth user to disable login and invalidate sessions
      const { error: banError } = await adminClient.auth.admin.updateUserById(
        targetMember.auth_user_id,
        { ban_duration: '876600h' } // ~100 years effectively permanent ban
      );

      if (banError) {
        // Attempt to revert the DB change
        await adminClient
          .from('admin_users')
          .update({ is_active: true })
          .eq('id', targetId);

        return NextResponse.json(
          { error: 'Failed to disable auth account' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        data: { id: targetId, isActive: false },
        message: `${targetMember.name} has been deactivated`,
      });
    }

    // action === 'reactivate'
    // Set is_active = true in admin_users
    const { error: updateError } = await adminClient
      .from('admin_users')
      .update({ is_active: true })
      .eq('id', targetId);

    if (updateError) {
      return NextResponse.json({ error: 'Failed to reactivate employee' }, { status: 500 });
    }

    // Unban the Auth user to re-enable login
    const { error: unbanError } = await adminClient.auth.admin.updateUserById(
      targetMember.auth_user_id,
      { ban_duration: 'none' }
    );

    if (unbanError) {
      // Attempt to revert the DB change
      await adminClient
        .from('admin_users')
        .update({ is_active: false })
        .eq('id', targetId);

      return NextResponse.json(
        { error: 'Failed to re-enable auth account' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      data: { id: targetId, isActive: true },
      message: `${targetMember.name} has been reactivated`,
    });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
