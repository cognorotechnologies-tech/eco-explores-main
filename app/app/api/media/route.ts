import { NextResponse } from 'next/server';
import { getServerClient } from '../_shared';
import { mediaFromRow, mediaToRow, validUuid } from '@/lib/supabase-mappers';

export async function GET() {
  const { client, response } = getServerClient();
  if (!client) return response;

  const { data, error } = await client
    .from('media_library')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: (data ?? []).map(mediaFromRow) });
}

export async function POST(request: Request) {
  const { client, response } = getServerClient();
  if (!client) return response;

  const body = await request.json();
  const row = mediaToRow(body);
  const query = validUuid(body.id)
    ? client.from('media_library').upsert(row, { onConflict: 'id' })
    : client.from('media_library').insert(row);
  const { data, error } = await query.select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: mediaFromRow(data) });
}
