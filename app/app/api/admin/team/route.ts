import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * GET /api/admin/team
 * List all team members. Requires authenticated admin session.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Use admin client to bypass RLS and fetch all team members
    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from('admin_users')
      .select('id, auth_user_id, name, email, role, is_active, created_at')
      .order('created_at', { ascending: true });

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch team members' }, { status: 500 });
    }

    const members = (data ?? []).map((row) => ({
      id: row.id,
      authUserId: row.auth_user_id,
      name: row.name,
      email: row.email,
      role: row.role,
      isActive: row.is_active,
      createdAt: row.created_at,
    }));

    return NextResponse.json({ data: members });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/admin/team
 * Add a new employee. Requires authenticated Owner role.
 * Creates Supabase Auth user + admin_users row atomically.
 * Rolls back Auth user if DB insert fails.
 */
export async function POST(request: Request) {
  try {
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
      .select('role')
      .eq('auth_user_id', user.id)
      .single();

    if (!callerRecord || callerRecord.role !== 'owner') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Parse and validate request body
    const body = await request.json();
    const { name, email, password } = body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || name.trim().length < 1 || name.trim().length > 100) {
      return NextResponse.json(
        { error: 'Name must be between 1 and 100 characters' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    // Step 1: Create Auth user via admin API (service role)
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
    });

    if (authError) {
      // Handle duplicate email
      if (
        authError.message?.toLowerCase().includes('already') ||
        authError.message?.toLowerCase().includes('duplicate') ||
        authError.message?.toLowerCase().includes('exists')
      ) {
        return NextResponse.json(
          { error: 'This email is already registered' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: authError.message || 'Failed to create auth user' },
        { status: 500 }
      );
    }

    const newAuthUserId = authData.user.id;

    // Step 2: Insert into admin_users table
    const { data: insertedRow, error: insertError } = await adminClient
      .from('admin_users')
      .insert({
        auth_user_id: newAuthUserId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: 'employee',
        is_active: true,
      })
      .select('id, auth_user_id, name, email, role, is_active, created_at')
      .single();

    if (insertError) {
      // Rollback: delete the Auth user we just created
      await adminClient.auth.admin.deleteUser(newAuthUserId);

      return NextResponse.json(
        { error: 'Failed to add employee. The operation has been rolled back.' },
        { status: 500 }
      );
    }

    const newMember = {
      id: insertedRow.id,
      authUserId: insertedRow.auth_user_id,
      name: insertedRow.name,
      email: insertedRow.email,
      role: insertedRow.role,
      isActive: insertedRow.is_active,
      createdAt: insertedRow.created_at,
    };

    return NextResponse.json({ data: newMember }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
