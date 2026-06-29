import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock, IndianRupee, Mountain, Users } from 'lucide-react';
import { ExitIntentPopup } from '@/components/ExitIntentPopup';
import { ImageFrame } from '@/components/ImageFrame';
import { PackageCard } from '@/components/PackageCard';
import { PageShell } from '@/components/PageShell';
import { ShareButtons } from '@/components/ShareButtons';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import { TrackPageView } from '@/components/analytics/TrackPageView';
import { destinationLabels, packageBySlug, packagesByDestination, resolveImageUrl, resolveImageUrls, settingValue } from '@/lib/data';
import { generateTourJsonLd, generateBreadcrumbJsonLd } from '@/lib/seo/tour-jsonld';
import { generateFaqJsonLd } from '@/lib/seo/faq-jsonld';
import { tourMetaDescription } from '@/lib/seo/meta-description';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

export async function generateStaticParams() {
  // Dynamic routes are generated on-demand via ISR
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await packageBySlug(slug);
  if (!pkg) return {};
  const imageUrl = await resolveImageUrl(pkg.heroImageId);
  const description = tourMetaDescription(pkg);
  const canonical = generateCanonicalUrl(`/tours/${slug}`);
  return {
    title: `${pkg.name} - ${pkg.durationDays} Day Himalayan Tour`,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: `${pkg.name} - ${pkg.durationDays} Day Tour | EcoExplores`,
      description,
      type: 'website',
      url: canonical,
      images: imageUrl ? [{ url: imageUrl, width: 1200, height: 630, alt: `${pkg.name} tour in ${destinationLabels[pkg.destination]}` }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${pkg.name} | EcoExplores`,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export default async function TourPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pkg = await packageBySlug(slug);
  if (!pkg) notFound();
  const similar = (await packagesByDestination(pkg.destination)).filter((item) => item.id !== pkg.id).slice(0, 3);

  const imageUrl = await resolveImageUrl(pkg.heroImageId);
  const similarImageUrls = await resolveImageUrls(similar.map((p) => p.heroImageId).filter(Boolean));
  const galleryImageUrls = await resolveImageUrls(pkg.imageIds.filter(Boolean));
  const contactWhatsapp = await settingValue('contact_whatsapp');
  const tourJsonLd = generateTourJsonLd(pkg, imageUrl);
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(pkg);
  const faqJsonLd = generateFaqJsonLd(pkg);

  const shareUrl = `${process.env.NEXT_PUBLIC_SITE_URL || ''}/tours/${slug}`;

  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(tourJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {faqJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      )}

      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'Destinations', href: `/destinations/${pkg.destination === 'ladakh' ? 'leh-ladakh' : pkg.destination}` },
        { label: destinationLabels[pkg.destination], href: `/destinations/${pkg.destination === 'ladakh' ? 'leh-ladakh' : pkg.destination}` },
        { label: pkg.name },
      ]} />

      <section className="relative flex min-h-[78vh] items-end overflow-hidden bg-deep px-[8%] pb-20 pt-32 text-white">
        <ImageFrame src={imageUrl} imageId={pkg.heroImageId} priority alt={`${pkg.name} trek through ${destinationLabels[pkg.destination]} mountains`} sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/55 to-transparent" />
        <div className="relative z-10 max-w-4xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold-light">{destinationLabels[pkg.destination]}</span>
          <h1 className="mt-4 font-display text-display-lg">{pkg.name}</h1>
          <p className="mt-5 max-w-2xl text-lg font-light leading-8 text-white/72">{pkg.tagline}</p>
          <Link href={`/quote?package=${pkg.slug}`} className="btn-primary mt-8">Get Quote</Link>
        </div>
      </section>

      {/* Share Buttons below hero */}
      <div className="flex items-center gap-4 bg-deep px-[8%] py-4 text-white">
        <span className="text-sm font-medium text-white/60">Share this tour:</span>
        <ShareButtons url={shareUrl} title={pkg.name} />
      </div>

      <TrackPageView slug={slug} />

      <section className="grid grid-cols-1 gap-4 bg-deep px-[8%] py-6 text-white sm:grid-cols-2 md:grid-cols-4">
        {[
          [Clock, `${pkg.durationDays} days`, 'Duration'],
          [Users, `${pkg.groupSizeMin}-${pkg.groupSizeMax}`, 'Group size'],
          [Mountain, pkg.difficulty, 'Difficulty'],
          [IndianRupee, `₹${pkg.priceFrom.toLocaleString('en-IN')}`, `Starting / ${pkg.pricePer}`]
        ].map(([Icon, value, label]) => (
          <div key={String(label)} className="rounded-card border border-white/10 bg-white/5 p-5">
            <Icon className="text-gold-light" />
            <div className="mt-3 font-display text-2xl">{String(value)}</div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">{String(label)}</div>
          </div>
        ))}
      </section>

      <section className="section-pad grid gap-12 bg-cream lg:grid-cols-[1fr_360px]">
        <article>
          <span className="eyebrow">About the tour</span>
          <p className="mt-4 text-lg leading-9 text-trail">{pkg.description}</p>
          <h2 className="mt-12 font-display text-display-sm text-forest">Day-by-day itinerary</h2>
          <div className="mt-6 grid gap-4">
            {pkg.itinerary.map((day) => (
              <div key={day.day} className="card p-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">Day {day.day}</div>
                <h3 className="mt-2 font-display text-2xl text-forest">{day.title}</h3>
                <p className="mt-2 text-sm leading-7 text-trail">{day.description}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="card p-6"><h3 className="font-display text-2xl text-forest">Inclusions</h3><ul className="mt-4 grid gap-2 text-sm text-trail">{pkg.inclusions.map((item) => <li key={item}>- {item}</li>)}</ul></div>
            <div className="card p-6"><h3 className="font-display text-2xl text-forest">Exclusions</h3><ul className="mt-4 grid gap-2 text-sm text-trail">{pkg.exclusions.map((item) => <li key={item}>- {item}</li>)}</ul></div>
          </div>
        </article>
        <aside className="h-fit rounded-card bg-forest p-7 text-white shadow-modal lg:sticky lg:top-28">
          <h2 className="font-display text-3xl">Ready for this route?</h2>
          <p className="mt-3 text-sm leading-7 text-white/65">Start with a four-minute quote request. Destination and package are prefilled.</p>
          <Link href={`/quote?package=${pkg.slug}`} className="btn-primary mt-6 w-full">Get Quote</Link>
        </aside>
      </section>

      <section className="section-pad bg-white">
        <span className="eyebrow">Gallery</span>
        <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {pkg.imageIds.map((imageId) => <div key={imageId} className="relative h-72 overflow-hidden rounded-card bg-mist"><ImageFrame src={galleryImageUrls[imageId]} imageId={imageId} loading="lazy" alt={`${pkg.name} gallery photo`} sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" /></div>)}
        </div>
      </section>

      {similar.length > 0 && (
        <section className="section-pad bg-cream">
          <span className="eyebrow">Similar packages</span>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">{similar.map((item) => <PackageCard key={item.id} pkg={item} heroImageUrl={similarImageUrls[item.heroImageId]} />)}</div>
        </section>
      )}

      <ExitIntentPopup tourName={pkg.name} whatsappNumber={contactWhatsapp} />
    </PageShell>
  );
}
