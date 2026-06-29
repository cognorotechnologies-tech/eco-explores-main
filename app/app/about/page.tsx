import type { Metadata } from 'next';
import { PageShell } from '@/components/PageShell';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

export const metadata: Metadata = {
  description: 'EcoExplores is a boutique Himalayan travel agency planning eco-conscious tours across Himachal Pradesh, Uttarakhand and Leh Ladakh since 2014.',
  alternates: {
    canonical: generateCanonicalUrl('/about'),
  },
};

export default function AboutPage() {
  return (
    <PageShell>
      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'About' },
      ]} />

      <section className="section-pad min-h-screen bg-cream pt-32">
        <span className="eyebrow">About EcoExplores</span>
        <h1 className="mt-4 max-w-4xl font-display text-display-lg text-forest">A boutique Himalayan travel agency for routes that deserve care.</h1>
        <p className="mt-8 max-w-3xl text-lg leading-9 text-trail">EcoExplores plans eco-conscious tours across Himachal Pradesh, Uttarakhand and Leh Ladakh from Greater Noida. The MVP is built so the owner can manage packages, images, quote requests and contacts without touching code.</p>
      </section>
    </PageShell>
  );
}
