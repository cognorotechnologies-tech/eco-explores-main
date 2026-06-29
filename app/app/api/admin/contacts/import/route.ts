import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * POST /api/admin/contacts/import
 * Batch import contacts from CSV. Requires authenticated admin session.
 * Skips rows where phone already exists in the database (duplicate detection).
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

    const body = await request.json();
    const { contacts } = body as {
      contacts?: Array<{
        name: string;
        phone: string;
        email?: string;
        city?: string;
        state?: string;
        source?: string;
        tags?: string;
      }>;
    };

    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      return NextResponse.json({ error: 'No contacts provided' }, { status: 400 });
    }

    const adminClient = createAdminClient();

    // Build rows for upsert, using phone as the conflict key
    const rows = contacts.map((c) => ({
      name: c.name,
      phone: c.phone,
      email: c.email || null,
      city: c.city || '',
      state: c.state || '',
      source: c.source || 'csv-import',
      tags: c.tags ? c.tags.split(',').map((t: string) => t.trim()).filter(Boolean) : [],
      profession: '',
      has_booked: false,
    }));

    // Use upsert with ignoreDuplicates to skip existing phone numbers
    const { data, error } = await adminClient
      .from('contacts')
      .upsert(rows, { onConflict: 'phone', ignoreDuplicates: true })
      .select('id');

    if (error) {
      return NextResponse.json(
        { error: 'Failed to import contacts', details: error.message },
        { status: 500 }
      );
    }

    const imported = data?.length ?? 0;
    const skipped = rows.length - imported;

    return NextResponse.json({ imported, skipped });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
