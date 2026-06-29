import { NextResponse } from 'next/server';
import { getServerClient } from '../../_shared';
import { quoteFromRow, quoteToRow, validUuid } from '@/lib/supabase-mappers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validUuid(id)) {
    return NextResponse.json({ error: 'Only Supabase UUID quote IDs can be updated through the API.' }, { status: 400 });
  }

  const { client, response } = getServerClient();
  if (!client) return response;

  const body = await request.json();
  const { data, error } = await client
    .from('quote_requests')
    .update(quoteToRow(body))
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: quoteFromRow(data) });
}
