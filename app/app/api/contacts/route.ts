import { NextResponse } from 'next/server';
import { getServerClient } from '../_shared';
import { contactFromRow } from '@/lib/supabase-mappers';

export async function GET() {
  const { client, response } = getServerClient();
  if (!client) return response;

  const { data, error } = await client
    .from('contacts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: (data ?? []).map(contactFromRow) });
}
