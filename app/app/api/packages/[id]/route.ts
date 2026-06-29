import { NextResponse } from 'next/server';
import { getServerClient } from '../../_shared';
import { packageFromRow, packageToRow, validUuid } from '@/lib/supabase-mappers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validUuid(id)) return NextResponse.json({ error: 'Invalid package UUID.' }, { status: 400 });
  const { client, response } = getServerClient();
  if (!client) return response;

  const body = await request.json();
  const { data, error } = await client
    .from('tour_packages')
    .update(packageToRow(body))
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: packageFromRow(data) });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validUuid(id)) return NextResponse.json({ error: 'Invalid package UUID.' }, { status: 400 });
  const { client, response } = getServerClient();
  if (!client) return response;

  // Check if any quotes reference this package
  const { data: quotesData } = await client
    .from('quote_requests')
    .select('id')
    .eq('package_id', id)
    .limit(5);

  if (quotesData && quotesData.length > 0) {
    return NextResponse.json({
      error: `Cannot delete: ${quotesData.length} quote request(s) reference this package. Remove the references first.`
    }, { status: 409 });
  }

  const { error } = await client.from('tour_packages').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      return NextResponse.json({
        error: 'Cannot delete: this package is referenced elsewhere. Remove all references first.'
      }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
