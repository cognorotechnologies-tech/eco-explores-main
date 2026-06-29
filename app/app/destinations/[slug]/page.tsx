import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ImageFrame } from '@/components/ImageFrame';
import { PackageCard } from '@/components/PackageCard';
import { PageShell } from '@/components/PageShell';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import { destinationLabels, packagesByDestination, resolveImageUrl, resolveImageUrls, settingValue } from '@/lib/data';
import { generateCanonicalUrl } from '@/lib/seo/canonical';
import type { Destination } from '@/lib/types';

const slugMap: Record<string, Destination> = {
  himachal: 'himachal',
  uttarakhand: 'uttarakhand',
  'leh-ladakh': 'ladakh'
};

const imageSetting: Record<Destination, string> = {
  himachal: 'himachal_hero_image_id',
  uttarakhand: 'uttarakhand_hero_image_id',
  ladakh: 'ladakh_hero_image_id',
  general: 'hero_image_id'
};

const destDescriptions: Record<string, string> = {
  himachal: 'Explore curated eco-tours in Himachal Pradesh. Pine forests, high passes and handpicked stays across Manali, Spiti and Shimla.',
  uttarakhand: 'Discover Uttarakhand treks and tours. Sacred trails, alpine meadows and responsible travel through Kedarnath, Rishikesh and beyond.',
  'leh-ladakh': 'Plan your Leh Ladakh adventure with EcoExplores. Blue lakes, monasteries and high-altitude expeditions with local expertise.',
};

export function generateStaticParams() {
  return Object.keys(slugMap).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const description = destDescriptions[slug] || 'Explore curated Himalayan eco-tours with EcoExplores. Responsible treks and handpicked stays.';
  return {
    description,
    alternates: {
      canonical: generateCanonicalUrl(`/destinations/${slug}`),
    },
  };
}

export default async function DestinationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const destination = slugMap[slug];
  if (!destination) notFound();
  const packages = await packagesByDestination(destination);
  const heroImageUrl = await resolveImageUrl(await settingValue(imageSetting[destination]));
  const packageImageUrls = await resolveImageUrls(packages.map((p) => p.heroImageId).filter(Boolean));

  return (
    <PageShell>
      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'Destinations', href: `/destinations/${slug}` },
        { label: destinationLabels[destination] },
      ]} />

      <section className="relative flex min-h-[72vh] items-end overflow-hidden bg-deep px-[8%] pb-20 pt-32 text-white">
        <ImageFrame src={heroImageUrl} priority alt={`Scenic landscape of ${destinationLabels[destination]}`} sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/55 to-transparent" />
        <div className="relative z-10 max-w-4xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold-light">Destination</span>
          <h1 className="mt-4 font-display text-display-lg">{destinationLabels[destination]}</h1>
          <p className="mt-5 max-w-2xl text-lg font-light leading-8 text-white/72">Curated routes, honest pacing and locally grounded planning for the season you are travelling in.</p>
          <Link href={`/quote?destination=${destination}`} className="btn-primary mt-8">Plan This Region</Link>
        </div>
      </section>
      <section className="section-pad bg-cream">
        <div className="mb-10 flex items-end justify-between gap-6">
          <div>
            <span className="eyebrow">Active packages</span>
            <h2 className="mt-3 font-display text-display-sm text-forest">{packages.length} ways to explore {destinationLabels[destination]}</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => <PackageCard key={pkg.id} pkg={pkg} heroImageUrl={packageImageUrls[pkg.heroImageId]} />)}
        </div>
      </section>
    </PageShell>
  );
}
