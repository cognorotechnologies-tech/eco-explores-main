import Link from 'next/link';
import type { Metadata } from 'next';
import { Compass, Leaf, Mountain, ShieldCheck, Star } from 'lucide-react';
import { PageShell } from '@/components/PageShell';
import { ImageFrame } from '@/components/ImageFrame';
import { PackageCard } from '@/components/PackageCard';
import { CounterStat } from '@/components/CounterStat';
import { CountdownTimer } from '@/components/CountdownTimer';
import { GallerySection } from '@/components/GallerySection';
import { LazySection } from '@/components/LazySection';
import { NewsletterCapture } from '@/components/NewsletterCapture';
import { generateLocalBusinessJsonLd } from '@/lib/seo/local-business-jsonld';
import { generateOfferJsonLd } from '@/lib/seo/offer-jsonld';
import { generateCanonicalUrl } from '@/lib/seo/canonical';
import {
  destinationLabels,
  featuredPackages,
  spiritualPackages,
  galleryImages,
  getSettingsBatch,
  packagesByDestination,
  testimonials,
  latestBlogPosts,
  resolveImageUrl,
  resolveImageUrls,
} from '@/lib/data';

export const metadata: Metadata = {
  description: 'EcoExplores offers curated Himalayan eco-tours across Himachal, Uttarakhand and Ladakh. Responsible treks, handpicked stays and local expertise since 2014.',
  alternates: {
    canonical: generateCanonicalUrl('/'),
  },
};

const destCards = [
  { key: 'himachal' as const, image: 'himachal_hero_image_id', href: '/destinations/himachal', label: 'Pine forests, cafes and high passes' },
  { key: 'uttarakhand' as const, image: 'uttarakhand_hero_image_id', href: '/destinations/uttarakhand', label: 'Meadows, temples and sacred trails' },
  { key: 'ladakh' as const, image: 'ladakh_hero_image_id', href: '/destinations/leh-ladakh', label: 'Blue lakes, monasteries and moonscapes' },
];

const whyCards: [string, typeof Mountain, string][] = [
  ['Local Mountain Judgment', Mountain, 'Every route tested in the season you travel. Conditions, road status, permit windows — handled before you ask.'],
  ['Eco-Conscious Pacing', Leaf, 'Shorter drives, fewer crowds, responsible stays. We slow things down so the mountains can actually breathe.'],
  ['Reliable Operations', ShieldCheck, 'Confirmed stays, backup plans, oxygen-ready Ladakh kits. We plan for what goes wrong, not just what goes right.'],
  ['Handpicked Stays', Compass, 'No random bookings. Every hotel, camp and homestay is visited first. Comfort without losing the view.'],
];

export default async function HomePage() {
  // Round-trip 1: Fetch settings batch + all content queries in parallel
  const homeSettingsKeys = [
    'urgency_enabled', 'urgency_deadline', 'hero_image_id',
    'hero_headline', 'hero_subheadline', 'urgency_headline',
    'urgency_subtext', 'urgency_cta_text', 'contact_whatsapp',
    'expert_photo_id', 'expert_name', 'expert_title',
    'himachal_hero_image_id', 'uttarakhand_hero_image_id', 'ladakh_hero_image_id',
    'contact_phone', 'contact_email', 'contact_address',
    'business_latitude', 'business_longitude', 'business_hours_json',
  ];

  const [settings, packages, spiritualPkgs, gallery, blogs, allTestimonials] = await Promise.all([
    getSettingsBatch(homeSettingsKeys),
    featuredPackages(),
    spiritualPackages(),
    galleryImages(),
    latestBlogPosts(),
    testimonials(),
  ]);

  // Extract settings values from batch result
  const urgencyEnabled = settings['urgency_enabled'] === 'true';
  const deadline = settings['urgency_deadline'] || '2026-08-31';
  const heroHeadline = settings['hero_headline'] || '';
  const heroSubheadline = settings['hero_subheadline'] || '';
  const urgencyHeadline = settings['urgency_headline'] || '';
  const urgencySubtext = settings['urgency_subtext'] || '';
  const urgencyCtaText = settings['urgency_cta_text'] || '';
  const contactWhatsapp = settings['contact_whatsapp'] || '919317623773';
  const expertName = settings['expert_name'] || '';
  const expertTitle = settings['expert_title'] || '';

  // Round-trip 2: Resolve images and destination package counts in parallel
  const [heroImageUrl, expertPhotoUrl, packageImageUrls, blogImageUrls, ...destResults] = await Promise.all([
    resolveImageUrl(settings['hero_image_id'] || ''),
    resolveImageUrl(settings['expert_photo_id'] || ''),
    resolveImageUrls(packages.map((p) => p.heroImageId).filter(Boolean)),
    resolveImageUrls(blogs.map((b) => b.coverImageId).filter(Boolean)),
    ...destCards.map(async (card) => {
      const [imageUrl, pkgs] = await Promise.all([
        resolveImageUrl(settings[card.image] || ''),
        packagesByDestination(card.key),
      ]);
      return { ...card, imageUrl, packageCount: pkgs.length };
    }),
  ]);

  const destCardData = destResults as Array<typeof destCards[number] & { imageUrl: string; packageCount: number }>;

  // Generate structured data
  const localBusinessJsonLd = generateLocalBusinessJsonLd(settings);
  const offerJsonLd = generateOfferJsonLd(settings, new Date());

  return (
    <PageShell>
      {/* Structured Data: LocalBusiness */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
      />
      {/* Structured Data: Offer (conditional) */}
      {offerJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(offerJsonLd) }}
        />
      )}
      {/* ═══ SECTION 1 — HERO ═══ */}
      <section className="relative flex min-h-screen items-center overflow-hidden bg-deep px-[8%] pt-24 text-white">
        <ImageFrame src={heroImageUrl} priority alt="Himalayan valley at sunrise" sizes="100vw" />
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_50%,rgba(61,139,120,0.12)_0%,transparent_60%)]" />
        <div className="absolute inset-0 bg-gradient-to-r from-deep/85 via-deep/40 to-transparent" />
        {/* SVG mountain silhouettes */}
        <svg className="absolute bottom-0 left-0 right-0 h-32 w-full" viewBox="0 0 1440 128" preserveAspectRatio="none">
          <path d="M0 128L180 80 360 100 540 60 720 90 900 50 1080 85 1260 65 1440 128z" fill="rgba(61,139,120,0.15)" />
          <path d="M0 128L200 90 400 110 600 75 800 105 1000 65 1200 95 1440 128z" fill="rgba(44,62,53,0.25)" />
          <path d="M0 128L160 105 320 115 500 95 700 115 900 100 1100 110 1300 100 1440 128z" fill="rgba(26,36,32,0.45)" />
        </svg>

        <div className="relative z-10 max-w-3xl py-28">
          <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-gold/35 bg-gold/10 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-gold-light">
            <span className="h-2 w-2 rounded-full bg-gold animate-pulse-dot" />
            Summer 2026 — Limited Slots Remaining
          </div>
          <h1 className="font-display text-display-xl leading-none">{heroHeadline}</h1>
          <p className="mt-6 max-w-xl text-lg font-light leading-8 text-white/70">{heroSubheadline}</p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link href="#packages" className="btn-primary">Explore Packages</Link>
            <Link href="/consultation" className="btn-light">Get Free Consultation</Link>
          </div>
        </div>

        {/* Floating stats card — hidden below 640px */}
        <aside className="absolute bottom-20 right-[8%] z-10 hidden rounded-card border border-teal/20 bg-deep/70 p-6 backdrop-blur-lg sm:block">
          <div className="font-display text-4xl text-gold-light">4.9★</div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white/50">500+ Happy Explorers</div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white/50">12+ Years Experience</div>
        </aside>

        {/* Scroll indicator */}
        <div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-center">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">Scroll</div>
          <div className="mx-auto mt-1 animate-bounce-gentle text-white/40">↓</div>
        </div>
      </section>

      {/* ═══ SECTION 2 — STATS BAR ═══ */}
      <section className="border-y border-teal/20 bg-deep px-[8%] py-7">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <CounterStat end={500} suffix="+" label="Explorers" />
          <div className="hidden h-10 w-px bg-white/10 sm:block" />
          <CounterStat end={3} label="States" />
          <div className="hidden h-10 w-px bg-white/10 sm:block" />
          <CounterStat end={12} suffix="+" label="Years" />
          <div className="hidden h-10 w-px bg-white/10 sm:block" />
          <CounterStat end={4} suffix=".9" label="Rating" />
          <div className="hidden h-10 w-px bg-white/10 sm:block" />
          <CounterStat end={100} suffix="%" label="Eco" />
        </div>
      </section>

      {/* ═══ SECTION 3 — DESTINATION PILLARS ═══ */}
      <section className="section-pad bg-cream">
        <span className="eyebrow">Where do you want to go</span>
        <h2 className="mt-3 max-w-3xl font-display text-display-md text-forest">Three Regions. Infinite <em>Stories.</em></h2>
        <p className="mt-4 max-w-xl text-[17px] font-light leading-8 text-trail">Each Himalayan region has its own rhythm. Pick a region and we will show you routes that match the season.</p>
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {destCardData.map((card) => (
            <Link key={card.key} href={card.href} className="group relative h-[420px] overflow-hidden rounded-[16px] shadow-card transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_20px_60px_rgba(44,62,53,0.15)]">
              {/* Background image with zoom on hover */}
              <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.08]">
                <ImageFrame src={card.imageUrl} alt={`Scenic landscape of ${destinationLabels[card.key]}`} destination={card.key} loading="eager" sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" />
              </div>
              {/* Gradient overlay — stronger at bottom for text readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/5" />
              {/* Package count badge — top right */}
              <div className="absolute right-4 top-4 z-10 rounded-full bg-white/90 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-forest shadow-sm backdrop-blur-sm">
                {card.packageCount} Trips
              </div>
              {/* Content — bottom */}
              <div className="absolute bottom-0 left-0 right-0 p-7 text-white">
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold-light">{card.label}</div>
                <h3 className="mt-2 font-display text-3xl leading-tight">{destinationLabels[card.key]}</h3>
                <div className="mt-4 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-white backdrop-blur-sm transition-all duration-300 group-hover:border-teal-light/50 group-hover:bg-teal/20 group-hover:text-teal-light">
                    Explore <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ═══ SECTION 4 — FEATURED PACKAGES ═══ */}
      <section id="packages" className="section-pad bg-white">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="eyebrow">Featured journeys</span>
            <h2 className="mt-3 font-display text-display-md text-forest">Built for travellers, not tourists.</h2>
          </div>
          <Link href="/quote" className="btn-secondary">Start Smart Quote</Link>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.slice(0, 6).map((pkg, i) => <PackageCard key={pkg.id} pkg={pkg} heroImageUrl={packageImageUrls[pkg.heroImageId]} loading={i < 3 ? 'eager' : 'lazy'} />)}
        </div>
        <div className="mt-8 text-center">
          <Link href="/quote" className="btn-secondary mt-8">View All Packages</Link>
        </div>
      </section>

      {/* ═══ SECTION 5 — URGENCY BANNER ═══ */}
      <LazySection minHeight={300}>
        {urgencyEnabled && (
          <section className="relative overflow-hidden bg-gradient-to-br from-terra via-terra to-[#c0392b] px-[8%] py-20 text-center text-white">
            {/* Decorative background elements */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute -left-20 -top-20 h-80 w-80 rounded-full bg-white/20 blur-3xl" />
              <div className="absolute -right-20 -bottom-20 h-96 w-96 rounded-full bg-gold/30 blur-3xl" />
            </div>
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(255,255,255,0.05)_0%,transparent_70%)]" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-sm">
                <span className="h-2 w-2 animate-pulse rounded-full bg-gold" />
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/90">☀️ Limited Time Offer</span>
              </div>
              <h2 className="mx-auto mt-5 max-w-4xl font-display text-display-md leading-tight">{urgencyHeadline}</h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg font-light leading-8 text-white/80">{urgencySubtext}</p>
              <CountdownTimer deadline={deadline} />
              <Link
                href={`https://wa.me/${contactWhatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Hi! I saw the summer offer on EcoExplores.')}`}
                className="mt-10 inline-flex items-center gap-2 rounded-btn bg-white px-8 py-4 font-display text-lg font-bold text-terra shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:bg-white/95"
              >
                {urgencyCtaText || 'Claim This Offer'}
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
              </Link>
              <p className="mt-4 text-xs text-white/50">No commitment required · Free consultation included</p>
            </div>
          </section>
        )}
      </LazySection>

      {/* ═══ SECTION 6 — SPIRITUAL TREKS ═══ */}
      <LazySection minHeight={500}>
        <section className="section-pad bg-deep text-white">
          <span className="eyebrow">Where adventure meets devotion</span>
          <h2 className="mt-3 font-display text-display-md">Sacred Peaks. <em>Timeless Journeys.</em></h2>
          {(() => {
            if (spiritualPkgs.length === 0) return <p className="mt-10 text-white/50">Spiritual trek packages coming soon.</p>;
            const gridCols = spiritualPkgs.length < 3 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3';
            return (
              <div className={`mt-10 grid grid-cols-1 gap-6 ${gridCols}`}>
                {spiritualPkgs.map((pkg) => (
                  <Link key={pkg.id} href={`/tours/${pkg.slug}`} className="group rounded-card border border-white/8 bg-white/[0.04] p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.08] hover:border-white/15">
                    <h3 className="font-display text-2xl">{pkg.name}</h3>
                    <p className="mt-3 line-clamp-2 text-sm font-light leading-7 text-white/60">{pkg.tagline}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {[`${pkg.durationDays} days`, pkg.difficulty, pkg.bestSeason].map((chip) => (
                        <span key={chip} className="rounded-btn bg-gold/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-gold-light">{chip}</span>
                      ))}
                    </div>
                    <span className="btn-ghost mt-5 text-teal-light">View Trek →</span>
                  </Link>
                ))}
              </div>
            );
          })()}
        </section>
      </LazySection>

      {/* ═══ SECTION 7 — FREE CONSULTATION ═══ */}
      <LazySection minHeight={500}>
        <section className="section-pad relative overflow-hidden bg-forest text-white">
          {/* Decorative background pattern */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />
          <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-gold-light">
                <span className="h-1.5 w-1.5 rounded-full bg-gold animate-pulse-dot" /> 100% Free · No Commitment
              </span>
              <h2 className="mt-5 font-display text-display-md leading-tight">Not Sure Which Trip Is <em>Right for You?</em></h2>
              <p className="mt-4 max-w-lg text-[16px] font-light leading-8 text-white/65">Tell us your month, group and travel style. We&apos;ll help you choose a route that fits the season and your energy.</p>
              {/* Expert card */}
              <div className="mt-6 flex items-center gap-4 rounded-[14px] border border-teal/20 bg-white/[0.06] p-4 backdrop-blur-sm">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-teal/30"><ImageFrame src={expertPhotoUrl} alt={`${expertName || 'Travel expert'} - EcoExplores consultant`} loading="lazy" sizes="64px" /></div>
                <div>
                  <h3 className="font-display text-lg">{expertName}</h3>
                  <p className="font-mono text-[11px] tracking-[0.06em] text-white/50">{expertTitle}</p>
                </div>
              </div>
              {/* Process steps — horizontal on desktop */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[['1', 'Submit request', '< 4 minutes'], ['2', 'We call you', 'Within 4 hours'], ['3', 'Get your plan', 'Route + costs']].map(([num, title, desc]) => (
                  <div key={num} className="flex items-center gap-3 rounded-[10px] border border-white/8 bg-white/[0.04] px-4 py-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold text-xs font-bold text-deep">{num}</span>
                    <div>
                      <div className="text-xs font-bold">{title}</div>
                      <div className="text-[11px] text-white/45">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[16px] border border-white/10 bg-white p-7 text-deep shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
              <h3 className="font-display text-2xl text-forest">Tell us the shape of your trip.</h3>
              <p className="mt-2 text-sm text-trail">We respond within 4 hours · No spam, ever.</p>
              <Link href="/consultation" className="btn-primary mt-6 w-full text-center">Book Free Consultation Call</Link>
            </div>
          </div>
        </section>
      </LazySection>

      {/* ═══ SECTION 8 — WHY ECOEXPLORES ═══ */}
      <LazySection minHeight={350}>
        <section className="section-pad bg-cream">
          <div className="mb-8 text-center">
            <span className="eyebrow">Why EcoExplores</span>
            <h2 className="mx-auto mt-3 max-w-2xl font-display text-display-md text-forest">What makes us <em>different.</em></h2>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {whyCards.map(([label, Icon, desc]) => (
              <div key={label} className="group rounded-[14px] border border-forest/8 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-teal/20">
                <div className="grid h-12 w-12 place-items-center rounded-[10px] bg-gradient-to-br from-teal/15 to-teal/5 transition-colors group-hover:from-teal/25 group-hover:to-teal/10">
                  <Icon className="text-teal" size={22} />
                </div>
                <h3 className="mt-4 font-display text-lg text-forest">{label}</h3>
                <p className="mt-2 text-[13px] leading-6 text-trail">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </LazySection>

      {/* ═══ SECTION 9 — PHOTO GALLERY ═══ */}
      <LazySection minHeight={400}>
        <section className="section-pad bg-white">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <span className="eyebrow">Photo library</span>
              <h2 className="mt-3 font-display text-display-md text-forest">Moments from the <em>mountains.</em></h2>
            </div>
          </div>
          <GallerySection items={gallery.slice(0, 8)} />
        </section>
      </LazySection>

      {/* ═══ SECTION 10 — TESTIMONIALS ═══ */}
      <LazySection minHeight={350}>
        <section className="section-pad relative overflow-hidden bg-deep text-white">
          {/* Subtle radial glow */}
          <div className="absolute left-1/2 top-0 h-[400px] w-[600px] -translate-x-1/2 rounded-full bg-teal/5 blur-[100px]" />
          <div className="relative">
            <div className="mb-8 text-center">
              <span className="eyebrow">What travellers say</span>
              <h2 className="mx-auto mt-3 max-w-xl font-display text-display-md">Real stories from real <em>explorers.</em></h2>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {allTestimonials.filter((t) => t.isFeatured).map((item) => (
                <article key={item.id} className="rounded-[14px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm transition-all duration-300 hover:bg-white/[0.08] hover:border-white/15">
                  <div className="flex gap-0.5 text-gold">{Array.from({ length: item.rating }).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}</div>
                  <p className="mt-4 text-[14px] italic leading-7 text-white/70">&ldquo;{item.text}&rdquo;</p>
                  <div className="mt-5 flex items-center gap-3 border-t border-white/8 pt-4">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal/30 to-teal/10 font-display text-xs text-teal-light">
                      {item.author.split(' ').map((n) => n[0]).join('')}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{item.author}</div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/40">{item.city}</div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </LazySection>

      {/* ═══ SECTION 11 — BLOG PREVIEW ═══ */}
      <LazySection minHeight={400}>
        <section className="section-pad bg-cream">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="eyebrow">Field notes</span>
              <h2 className="mt-3 font-display text-display-md text-forest">Guides from the <em>trail.</em></h2>
            </div>
            <Link href="/blog" className="btn-secondary">All Guides</Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {blogs.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="group overflow-hidden rounded-[14px] border border-forest/8 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                <div className="relative h-48 overflow-hidden">
                  <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                    <ImageFrame src={blogImageUrls[post.coverImageId]} imageId={post.coverImageId} loading="lazy" alt={`Cover image for ${post.title}`} sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-teal/10 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-teal">{destinationLabels[post.category]}</span>
                    <span className="text-[11px] text-trail">{post.readTime}</span>
                  </div>
                  <h3 className="mt-3 font-display text-xl leading-tight text-forest">{post.title}</h3>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-trail">{post.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </LazySection>

      {/* ═══ SECTION 12 — NEWSLETTER CAPTURE ═══ */}
      <LazySection minHeight={150}>
        <section className="px-[8%] py-10 bg-white">
          <div className="mx-auto max-w-2xl">
            <NewsletterCapture />
          </div>
        </section>
      </LazySection>
    </PageShell>
  );
}
