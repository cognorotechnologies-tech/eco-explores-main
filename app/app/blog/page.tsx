import type { Metadata } from 'next';
import Link from 'next/link';
import { ImageFrame } from '@/components/ImageFrame';
import { PageShell } from '@/components/PageShell';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import { destinationLabels, latestBlogPosts, resolveImageUrls } from '@/lib/data';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

export const metadata: Metadata = {
  description: 'Practical Himalayan travel guides, trek reports and seasonal tips from EcoExplores. Plan smarter trips to Himachal, Uttarakhand and Ladakh.',
  alternates: {
    canonical: generateCanonicalUrl('/blog'),
  },
};

export default async function BlogPage() {
  const posts = await latestBlogPosts(9);

  // Resolve cover image URLs in batch
  const imageIds = posts.map(p => p.coverImageId).filter(Boolean);
  const imageUrls = await resolveImageUrls(imageIds);

  return (
    <PageShell>
      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'Blog' },
      ]} />

      <section className="section-pad min-h-screen bg-cream pt-32">
        <span className="eyebrow">Field notes</span>
        <h1 className="mt-4 font-display text-display-lg text-forest">Practical Himalayan travel guides.</h1>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.id} href={`/blog/${post.slug}`} className="card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
              <div className="relative h-56"><ImageFrame src={imageUrls[post.coverImageId] || null} destination={post.category} alt={`Cover image for ${post.title}`} sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" /></div>
              <div className="p-6">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">{destinationLabels[post.category]}</span>
                <h2 className="mt-3 font-display text-2xl text-forest">{post.title}</h2>
                <p className="mt-3 text-sm leading-7 text-trail">{post.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
