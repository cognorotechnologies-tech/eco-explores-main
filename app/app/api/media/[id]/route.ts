import { NextResponse } from 'next/server';
import { getServerClient } from '../../_shared';
import { mediaFromRow, mediaToRow, validUuid } from '@/lib/supabase-mappers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validUuid(id)) return NextResponse.json({ error: 'Invalid media UUID.' }, { status: 400 });
  const { client, response } = getServerClient();
  if (!client) return response;

  const body = await request.json();
  const { data, error } = await client
    .from('media_library')
    .update(mediaToRow(body))
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: mediaFromRow(data) });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validUuid(id)) return NextResponse.json({ error: 'Invalid media UUID.' }, { status: 400 });
  const { client, response } = getServerClient();
  if (!client) return response;

  // Check which packages and blog posts reference this image
  const [packagesRes, blogsRes] = await Promise.all([
    client.from('tour_packages').select('name').eq('hero_image_id', id),
    client.from('blog_posts').select('title').eq('cover_image_id', id),
  ]);

  const usedBy: string[] = [];
  if (packagesRes.data && packagesRes.data.length > 0) {
    usedBy.push(...packagesRes.data.map((p: { name: string }) => `Package: "${p.name}"`));
  }
  if (blogsRes.data && blogsRes.data.length > 0) {
    usedBy.push(...blogsRes.data.map((b: { title: string }) => `Blog: "${b.title}"`));
  }

  if (usedBy.length > 0) {
    return NextResponse.json({
      error: `Cannot delete: this image is used by ${usedBy.join(', ')}. Remove the reference first.`
    }, { status: 409 });
  }

  const { error } = await client.from('media_library').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      return NextResponse.json({ error: 'Cannot delete: this image is referenced elsewhere. Remove all references first.' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
