import { NextResponse } from 'next/server';
import { getServerClient } from '../_shared';
import { settingFromRow, settingToRow } from '@/lib/supabase-mappers';

export async function GET() {
  const { client, response } = getServerClient();
  if (!client) return response;

  const { data, error } = await client
    .from('site_settings')
    .select('*')
    .order('section', { ascending: true })
    .order('label', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: (data ?? []).map(settingFromRow) });
}

export async function PUT(request: Request) {
  const { client, response } = getServerClient();
  if (!client) return response;

  const body = await request.json();
  const rows = Array.isArray(body) ? body.map(settingToRow) : [];
  const { data, error } = await client
    .from('site_settings')
    .upsert(rows, { onConflict: 'key' })
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: (data ?? []).map(settingFromRow) });
}
