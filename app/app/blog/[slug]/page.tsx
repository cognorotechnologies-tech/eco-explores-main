import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { ImageFrame } from '@/components/ImageFrame';
import { PageShell } from '@/components/PageShell';
import { ShareButtons } from '@/components/ShareButtons';
import { NewsletterCapture } from '@/components/NewsletterCapture';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import { destinationLabels, blogPostBySlug, resolveImageUrl } from '@/lib/data';
import { blogMetaDescription } from '@/lib/seo/meta-description';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await blogPostBySlug(slug);
  if (!post) return {};
  const coverUrl = await resolveImageUrl(post.coverImageId);
  const description = blogMetaDescription(post);
  const canonical = generateCanonicalUrl(`/blog/${slug}`);
  return {
    title: `${post.title} | EcoExplores Blog`,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: post.title,
      description,
      type: 'article',
      url: canonical,
      publishedTime: post.publishedAt || undefined,
      images: coverUrl ? [{ url: coverUrl, width: 1200, height: 630, alt: post.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: coverUrl ? [coverUrl] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await blogPostBySlug(slug);
  if (!post) notFound();

  const coverUrl = await resolveImageUrl(post.coverImageId);
  const shareUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'https://ecoexplores.com'}/blog/${post.slug}`;

  return (
    <PageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.excerpt,
            image: coverUrl || undefined,
            datePublished: post.publishedAt || undefined,
            author: {
              '@type': 'Organization',
              name: 'EcoExplores',
              url: process.env.NEXT_PUBLIC_SITE_URL || 'https://ecoexplores.com',
            },
            publisher: {
              '@type': 'Organization',
              name: 'EcoExplores',
              url: process.env.NEXT_PUBLIC_SITE_URL || 'https://ecoexplores.com',
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': shareUrl,
            },
          }),
        }}
      />
      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'Blog', href: '/blog' },
        { label: post.title },
      ]} />

      <article className="bg-cream">
        {/* Hero */}
        <section className="relative flex min-h-[50vh] items-end overflow-hidden bg-deep px-[8%] pb-16 pt-32 text-white">
          <ImageFrame src={coverUrl} priority destination={post.category} alt={`Cover image for ${post.title}`} sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/50 to-transparent" />
          <div className="relative z-10 max-w-4xl">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold-light">
              {destinationLabels[post.category]} · {post.readTime} read
            </span>
            <h1 className="mt-4 font-display text-display-lg">{post.title}</h1>
            {post.excerpt && (
              <p className="mt-4 max-w-2xl text-lg font-light leading-8 text-white/70">{post.excerpt}</p>
            )}
          </div>
        </section>

        {/* Content */}
        <section className="mx-auto max-w-3xl px-6 py-16">
          {/* Social Share at top of content */}
          <div className="mb-10 flex items-center gap-4 border-b border-forest/10 pb-6">
            <span className="text-sm font-medium text-trail">Share this guide:</span>
            <ShareButtons url={shareUrl} title={post.title} />
          </div>

          {/* Markdown Body */}
          <div className="prose prose-lg prose-forest max-w-none">
            <ReactMarkdown
              components={{
                h2: ({ children }) => (
                  <h2 className="mt-12 mb-4 font-display text-display-sm text-forest">{children}</h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mt-8 mb-3 font-display text-2xl text-forest">{children}</h3>
                ),
                p: ({ children }) => (
                  <p className="mb-5 text-[17px] leading-8 text-trail">{children}</p>
                ),
                ul: ({ children }) => (
                  <ul className="mb-5 space-y-2 pl-5">{children}</ul>
                ),
                li: ({ children }) => (
                  <li className="text-[16px] leading-7 text-trail">
                    <span className="mr-2 text-teal">•</span>{children}
                  </li>
                ),
                strong: ({ children }) => (
                  <strong className="font-bold text-forest">{children}</strong>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="my-6 border-l-4 border-gold pl-5 italic text-trail/80">{children}</blockquote>
                ),
              }}
            >
              {post.body}
            </ReactMarkdown>
          </div>

          {/* CTA */}
          <div className="mt-14 rounded-card bg-forest p-8 text-white">
            <h2 className="font-display text-3xl">Planning a trip to {destinationLabels[post.category]}?</h2>
            <p className="mt-3 text-lg font-light text-white/65">Get a free personalised quote based on your month, group and travel style.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href={`/quote?destination=${post.category}`} className="btn-primary">Get Quote</Link>
              <Link href="/consultation" className="btn-light">Free Consultation</Link>
            </div>
          </div>

          {/* Newsletter Capture after blog content */}
          <div className="mt-12">
            <NewsletterCapture />
          </div>

          {/* Bottom Share */}
          <div className="mt-10 flex items-center gap-4 border-t border-forest/10 pt-6">
            <span className="text-sm font-medium text-trail">Enjoyed this? Share it:</span>
            <ShareButtons url={shareUrl} title={post.title} />
          </div>
        </section>
      </article>
    </PageShell>
  );
}
