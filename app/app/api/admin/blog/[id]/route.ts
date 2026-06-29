import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/blog/[id]
 * Get a single blog post by ID for editing.
 * Requires authenticated admin session.
 */
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from('blog_posts')
      .select('id, slug, title, category, excerpt, body, cover_image_id, read_time, published_at, is_published, created_at, updated_at')
      .eq('id', id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Blog post not found' }, { status: 404 });
    }

    const post = {
      id: data.id,
      slug: data.slug,
      title: data.title,
      category: data.category,
      excerpt: data.excerpt ?? '',
      body: data.body ?? '',
      coverImageId: data.cover_image_id ?? '',
      readTime: data.read_time ?? '',
      publishedAt: data.published_at ?? '',
      isPublished: data.is_published ?? false,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    return NextResponse.json({ data: post });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PUT /api/admin/blog/[id]
 * Update an existing blog post.
 * Requires authenticated admin session.
 * Triggers revalidation if publishedAt is set.
 */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, slug, category, excerpt, content, coverImageId, readTime, publishedAt } =
      body as {
        title?: string;
        slug?: string;
        category?: string;
        excerpt?: string;
        content?: string;
        coverImageId?: string;
        readTime?: string;
        publishedAt?: string | null;
      };

    // Validate required fields
    if (!title || title.trim().length === 0) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    if (!slug || slug.trim().length === 0) {
      return NextResponse.json({ error: 'Slug is required' }, { status: 400 });
    }

    const adminClient = createAdminClient();

    // Check the post exists
    const { data: existingPost } = await adminClient
      .from('blog_posts')
      .select('id, slug, published_at')
      .eq('id', id)
      .single();

    if (!existingPost) {
      return NextResponse.json({ error: 'Blog post not found' }, { status: 404 });
    }

    // Check for slug conflict with other posts
    const { data: slugConflict } = await adminClient
      .from('blog_posts')
      .select('id')
      .eq('slug', slug.trim())
      .neq('id', id)
      .maybeSingle();

    if (slugConflict) {
      return NextResponse.json(
        { error: 'Another blog post with this slug already exists' },
        { status: 409 }
      );
    }

    const isPublished = !!publishedAt;
    const oldSlug = existingPost.slug;

    const { data: updated, error: updateError } = await adminClient
      .from('blog_posts')
      .update({
        title: title.trim(),
        slug: slug.trim(),
        category: category ?? 'general',
        excerpt: excerpt ?? '',
        body: content ?? '',
        cover_image_id: coverImageId || null,
        read_time: readTime ?? '',
        published_at: publishedAt || null,
        is_published: isPublished,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id, slug, title, category, excerpt, body, cover_image_id, read_time, published_at, is_published, created_at, updated_at')
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message || 'Failed to update blog post' },
        { status: 500 }
      );
    }

    // Trigger revalidation if published
    if (publishedAt) {
      try {
        const origin = request.headers.get('origin') || request.headers.get('host') || '';
        const baseUrl = origin.startsWith('http') ? origin : `http://${origin}`;

        const pathsToRevalidate = ['/blog', `/blog/${slug.trim()}`];
        // If slug changed, also revalidate the old slug path
        if (oldSlug !== slug.trim()) {
          pathsToRevalidate.push(`/blog/${oldSlug}`);
        }

        await fetch(`${baseUrl}/api/admin/revalidate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            cookie: request.headers.get('cookie') || '',
          },
          body: JSON.stringify({ paths: pathsToRevalidate }),
        });
      } catch {
        // Revalidation failure is non-critical; content is saved
      }
    }

    const post = {
      id: updated.id,
      slug: updated.slug,
      title: updated.title,
      category: updated.category,
      excerpt: updated.excerpt ?? '',
      body: updated.body ?? '',
      coverImageId: updated.cover_image_id ?? '',
      readTime: updated.read_time ?? '',
      publishedAt: updated.published_at ?? '',
      isPublished: updated.is_published ?? false,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
    };

    return NextResponse.json({ data: post });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/blog/[id]
 * Delete a blog post.
 * Requires authenticated admin session.
 */
export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminClient = createAdminClient();

    // Get the post slug before deleting (for revalidation)
    const { data: existingPost } = await adminClient
      .from('blog_posts')
      .select('id, slug, published_at')
      .eq('id', id)
      .single();

    if (!existingPost) {
      return NextResponse.json({ error: 'Blog post not found' }, { status: 404 });
    }

    const { error: deleteError } = await adminClient
      .from('blog_posts')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return NextResponse.json(
        { error: deleteError.message || 'Failed to delete blog post' },
        { status: 500 }
      );
    }

    // Trigger revalidation if the post was published
    if (existingPost.published_at) {
      try {
        const origin = request.headers.get('origin') || request.headers.get('host') || '';
        const baseUrl = origin.startsWith('http') ? origin : `http://${origin}`;
        await fetch(`${baseUrl}/api/admin/revalidate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            cookie: request.headers.get('cookie') || '',
          },
          body: JSON.stringify({ paths: ['/blog', `/blog/${existingPost.slug}`] }),
        });
      } catch {
        // Revalidation failure is non-critical
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
