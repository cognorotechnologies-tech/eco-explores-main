import type { MetadataRoute } from 'next';
import { createAdminClient } from '@/lib/supabase/admin';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://ecoexplores.com';
  const staticRoutes = ['', '/about', '/destinations/himachal', '/destinations/uttarakhand', '/destinations/leh-ladakh', '/consultation', '/quote', '/blog', '/contact', '/privacy'];

  const supabase = createAdminClient();

  const [packagesRes, blogRes] = await Promise.all([
    supabase.from('tour_packages').select('slug').eq('is_active', true),
    supabase.from('blog_posts').select('slug').eq('is_published', true),
  ]);

  const packageSlugs = (packagesRes.data ?? []).map((row) => row.slug as string);
  const blogSlugs = (blogRes.data ?? []).map((row) => row.slug as string);

  return [
    ...staticRoutes.map((route) => ({ url: `${base}${route}`, lastModified: new Date() })),
    ...packageSlugs.map((slug) => ({ url: `${base}/tours/${slug}`, lastModified: new Date() })),
    ...blogSlugs.map((slug) => ({ url: `${base}/blog/${slug}`, lastModified: new Date() })),
  ];
}
