import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import { PageShell } from '@/components/PageShell';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import GoogleMapsEmbed from '@/components/seo/GoogleMapsEmbed';
import { getSettingsBatch } from '@/lib/data';
import { generateLocalBusinessJsonLd } from '@/lib/seo/local-business-jsonld';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

export const metadata: Metadata = {
  description: 'Contact EcoExplores for Himalayan tour inquiries. Reach us by phone, email or visit our office in Shimla, Himachal Pradesh.',
  alternates: {
    canonical: generateCanonicalUrl('/contact'),
  },
};

export default async function ContactPage() {
  const settingsKeys = [
    'contact_phone', 'contact_email', 'contact_address',
    'business_latitude', 'business_longitude', 'business_hours_json',
    'maps_embed_query',
  ];
  const settings = await getSettingsBatch(settingsKeys);

  const phone = settings['contact_phone'] || '';
  const email = settings['contact_email'] || '';
  const address = settings['contact_address'] || '';
  const mapsQuery = settings['maps_embed_query'] || 'EcoExplores, Shimla, Himachal Pradesh';

  const localBusinessJsonLd = generateLocalBusinessJsonLd(settings);

  return (
    <PageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
      />

      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'Contact' },
      ]} />

      <section className="section-pad min-h-screen bg-cream pt-32">
        <span className="eyebrow">Contact</span>
        <h1 className="mt-4 font-display text-display-lg text-forest">Start with a question. We will help shape the route.</h1>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="card p-7"><Phone className="text-teal" /><h2 className="mt-4 font-display text-2xl">Phone</h2><p className="mt-2 text-trail">{phone}</p></div>
          <div className="card p-7"><Mail className="text-teal" /><h2 className="mt-4 font-display text-2xl">Email</h2><p className="mt-2 text-trail">{email}</p></div>
          <div className="card p-7"><MapPin className="text-teal" /><h2 className="mt-4 font-display text-2xl">Office</h2><p className="mt-2 text-trail">{address}</p></div>
        </div>
        <Link href="/quote" className="btn-primary mt-10">Request Quote</Link>

        {/* Google Maps Embed */}
        <div className="mt-12">
          <GoogleMapsEmbed query={mapsQuery} title="EcoExplores office location on Google Maps" />
        </div>
      </section>
    </PageShell>
  );
}
