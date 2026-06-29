import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { packageFromRow, mediaFromRow, settingFromRow } from '@/lib/supabase/mappers';
import type { BlogPost, Destination, MediaItem, SiteSetting, Testimonial, TourPackage } from './types';

// Re-export static labels for convenience (server components can import from here)
export { destinationLabels, getImageFallback } from './data-labels';

// Use admin client for public data reads — bypasses auth rate limits
// This is safe because all public queries only SELECT from tables with public RLS policies
function getClient() {
  return createAdminClient();
}

// ─── Row mappers for types not in supabase-mappers ───────────────────────────

function testimonialFromRow(row: any): Testimonial {
  return {
    id: row.id,
    author: row.author,
    city: row.city ?? '',
    rating: row.rating ?? 5,
    text: row.text,
    packageId: row.package_id ?? undefined,
    destination: row.destination ?? 'general',
    photoUrl: row.photo_url ?? undefined,
    isFeatured: row.is_featured ?? false,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

function blogPostFromRow(row: any): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category ?? 'general',
    excerpt: row.excerpt ?? '',
    body: row.body ?? '',
    coverImageId: row.cover_image_id ?? '',
    readTime: row.read_time ?? '',
    publishedAt: row.published_at ?? '',
  };
}

// ─── Async data functions (query Supabase) ───────────────────────────────────

export async function getAllSettings(): Promise<SiteSetting[]> {
  const supabase = getClient();
  const { data, error } = await supabase.from('site_settings').select('*');
  if (error) throw new Error(`Failed to fetch settings: ${error.message}`);
  return (data ?? []).map(settingFromRow);
}

export const settingValue = cache(async (key: string, fallback = ''): Promise<string> => {
  const supabase = getClient();
  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', key)
    .single();
  return data?.value ?? fallback;
});

export const getSettingsBatch = cache(async (keys: string[]): Promise<Record<string, string>> => {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', keys);

  if (error) throw new Error(`Failed to fetch settings batch: ${error.message}`);

  const result: Record<string, string> = {};
  for (const row of data ?? []) {
    result[row.key] = row.value ?? '';
  }
  return result;
});

export async function getAllMedia(): Promise<MediaItem[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('media_library')
    .select('*')
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw new Error(`Failed to fetch media: ${error.message}`);
  return (data ?? []).map(mediaFromRow);
}

export async function resolveImageUrl(imageId?: string | null): Promise<string | null> {
  if (!imageId) return null;
  const supabase = getClient();
  const { data } = await supabase
    .from('media_library')
    .select('url')
    .eq('id', imageId)
    .eq('is_active', true)
    .single();
  return data?.url ?? null;
}

export async function resolveImageUrls(imageIds: string[]): Promise<Record<string, string>> {
  const validIds = imageIds.filter(Boolean);
  if (validIds.length === 0) return {};
  const supabase = getClient();
  const { data } = await supabase
    .from('media_library')
    .select('id, url')
    .in('id', validIds)
    .eq('is_active', true);
  const result: Record<string, string> = {};
  for (const row of data ?? []) {
    result[row.id] = row.url;
  }
  return result;
}

export async function activePackages(): Promise<TourPackage[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('tour_packages')
    .select('*')
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw new Error(`Failed to fetch packages: ${error.message}`);
  return (data ?? []).map(packageFromRow);
}

export async function spiritualPackages(): Promise<TourPackage[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('tour_packages')
    .select('*')
    .eq('is_active', true)
    .eq('category', 'spiritual')
    .order('sort_order')
    .limit(6);
  if (error) throw new Error(`Failed to fetch spiritual packages: ${error.message}`);
  return (data ?? []).map(packageFromRow);
}

export async function featuredPackages(): Promise<TourPackage[]> {
  const supabase = getClient();
  // First try featured packages
  const { data, error } = await supabase
    .from('tour_packages')
    .select('*')
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('sort_order')
    .limit(6);
  if (error) throw new Error(`Failed to fetch featured packages: ${error.message}`);
  const featured = (data ?? []).map(packageFromRow);
  // If fewer than 6 featured, fill with other active packages
  if (featured.length < 6) {
    const featuredIds = featured.map(p => p.id);
    const { data: extra } = await supabase
      .from('tour_packages')
      .select('*')
      .eq('is_active', true)
      .not('id', 'in', `(${featuredIds.join(',')})`)
      .order('sort_order')
      .limit(6 - featured.length);
    if (extra) {
      featured.push(...extra.map(packageFromRow));
    }
  }
  return featured;
}

export async function packagesByDestination(destination: Destination): Promise<TourPackage[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('tour_packages')
    .select('*')
    .eq('is_active', true)
    .eq('destination', destination)
    .order('sort_order');
  if (error) throw new Error(`Failed to fetch packages: ${error.message}`);
  return (data ?? []).map(packageFromRow);
}

export async function packageBySlug(slug: string): Promise<TourPackage | undefined> {
  const supabase = getClient();
  const { data } = await supabase
    .from('tour_packages')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();
  return data ? packageFromRow(data) : undefined;
}

export async function galleryImages(): Promise<MediaItem[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('media_library')
    .select('*')
    .eq('is_active', true)
    .in('section_tag', ['gallery', 'destination', 'package', 'hero'])
    .order('sort_order');
  if (error) throw new Error(`Failed to fetch gallery: ${error.message}`);
  return (data ?? []).map(mediaFromRow);
}

export async function latestBlogPosts(limit = 3): Promise<BlogPost[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to fetch blog posts: ${error.message}`);
  return (data ?? []).map(blogPostFromRow);
}

export async function blogPostBySlug(slug: string): Promise<BlogPost | undefined> {
  const supabase = getClient();
  const { data } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .single();
  return data ? blogPostFromRow(data) : undefined;
}

export async function testimonials(): Promise<Testimonial[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .eq('is_featured', true)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch testimonials: ${error.message}`);
  return (data ?? []).map(testimonialFromRow);
}

export async function allPackageSlugs(): Promise<string[]> {
  const supabase = getClient();
  const { data } = await supabase
    .from('tour_packages')
    .select('slug')
    .eq('is_active', true);
  return (data ?? []).map((row) => row.slug);
}

export async function allBlogSlugs(): Promise<string[]> {
  const supabase = getClient();
  const { data } = await supabase
    .from('blog_posts')
    .select('slug')
    .eq('is_published', true);
  return (data ?? []).map((row) => row.slug);
}
