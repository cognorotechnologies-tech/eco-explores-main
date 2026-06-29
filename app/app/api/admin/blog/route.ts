import { NextResponse } from 'next/server';
import { getServerClient, errorResponse } from '../../_shared';
import { blogPostFromRow, blogPostToRow, validUuid } from '@/lib/supabase-mappers';

export async function GET() {
  const { client, response } = getServerClient();
  if (!client) return response;

  const { data, error } = await client
    .from('blog_posts')
    .select('*')
    .order('published_at', { ascending: false, nullsFirst: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: (data ?? []).map(blogPostFromRow) });
}

export async function POST(request: Request) {
  const { client, response } = getServerClient();
  if (!client) return response;

  try {
    const body = await request.json();
    const row = blogPostToRow(body);

    const { data, error } = await client
      .from('blog_posts')
      .insert(row)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ data: blogPostFromRow(data) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(request: Request) {
  const { client, response } = getServerClient();
  if (!client) return response;

  try {
    const body = await request.json();

    if (!body.id || !validUuid(body.id)) {
      return NextResponse.json({ error: 'Valid post ID is required for update' }, { status: 400 });
    }

    const row = blogPostToRow(body);
    // Remove id from the update payload — it's used in the filter
    const { id, ...updateFields } = row as Record<string, unknown>;

    const { data, error } = await client
      .from('blog_posts')
      .update(updateFields)
      .eq('id', body.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ data: blogPostFromRow(data) });
  } catch (err) {
    return errorResponse(err);
  }
}
