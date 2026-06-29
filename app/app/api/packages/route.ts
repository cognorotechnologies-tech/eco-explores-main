import { NextResponse } from 'next/server';
import { getServerClient } from '../_shared';
import { packageFromRow, packageToRow, validUuid } from '@/lib/supabase-mappers';

export async function GET() {
  const { client, response } = getServerClient();
  if (!client) return response;

  const { data, error } = await client
    .from('tour_packages')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: (data ?? []).map(packageFromRow) });
}

export async function POST(request: Request) {
  const { client, response } = getServerClient();
  if (!client) return response;

  const body = await request.json();
  const row = packageToRow(body);
  const query = validUuid(body.id)
    ? client.from('tour_packages').upsert(row, { onConflict: 'id' })
    : client.from('tour_packages').insert(row);
  const { data, error } = await query.select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: packageFromRow(data) });
}
