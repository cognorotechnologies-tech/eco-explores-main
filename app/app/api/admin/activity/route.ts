import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * GET /api/admin/activity?offset=0&limit=20&type=all
 * Paginated activity logs with actor name.
 * Requires authenticated admin session.
 */
export async function GET(request: NextRequest) {
  try {
    // Validate admin session
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse and validate query params
    const { searchParams } = request.nextUrl;

    const offsetParam = searchParams.get('offset');
    const limitParam = searchParams.get('limit');
    const typeParam = searchParams.get('type');

    const offset = offsetParam ? parseInt(offsetParam, 10) : 0;
    const limit = limitParam ? parseInt(limitParam, 10) : 20;
    const type = typeParam ?? 'all';

    if (isNaN(offset) || offset < 0) {
      return NextResponse.json({ error: 'Invalid offset parameter' }, { status: 400 });
    }

    if (isNaN(limit) || limit < 1 || limit > 50) {
      return NextResponse.json({ error: 'Invalid limit parameter (must be 1-50)' }, { status: 400 });
    }

    if (!['quotes', 'content', 'all'].includes(type)) {
      return NextResponse.json({ error: 'Invalid type parameter (must be quotes, content, or all)' }, { status: 400 });
    }

    // Use admin client to bypass RLS for activity_logs query
    const adminClient = createAdminClient();

    // Build the query with actor name join
    let query = adminClient
      .from('activity_logs')
      .select('*, admin_users!left(name)', { count: 'exact' });

    // Apply entity_type filter based on type param
    if (type === 'quotes') {
      query = query.ilike('entity_type', '%quote%');
    } else if (type === 'content') {
      query = query.in('entity_type', ['blog', 'package']);
    }

    // Order by created_at descending and apply pagination
    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch activity logs' }, { status: 500 });
    }

    // Map rows to ActivityLogWithActor shape
    const logs = (data ?? []).map((row) => {
      const adminUser = row.admin_users as { name: string } | null;
      return {
        id: row.id,
        actorId: row.actor_id,
        actorName: adminUser?.name ?? 'System',
        entityType: row.entity_type,
        entityId: row.entity_id,
        action: row.action,
        metadata: row.metadata ?? {},
        createdAt: row.created_at,
      };
    });

    return NextResponse.json({ data: logs, total: count ?? 0 });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
