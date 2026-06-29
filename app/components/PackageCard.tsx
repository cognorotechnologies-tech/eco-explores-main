'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { cardHover } from '@/lib/animations';
import { destinationLabels } from '@/lib/data-labels';
import { ImageFrame } from './ImageFrame';
import type { TourPackage } from '@/lib/types';

const destColors: Record<string, string> = {
  himachal: 'bg-teal/80',
  uttarakhand: 'bg-terra/80',
  ladakh: 'bg-[#1F3A5C]/80',
};

export function PackageCard({ pkg, heroImageUrl, loading }: { pkg: TourPackage; heroImageUrl?: string | null; loading?: 'eager' | 'lazy' }) {
  return (
    <motion.div variants={cardHover} initial="rest" whileHover="hover">
      <Link href={`/tours/${pkg.slug}`} className="group block overflow-hidden rounded-card border border-forest/8 bg-white shadow-card">
        {/* Image area */}
        <div className="relative h-[220px] overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-[600ms] ease-eco group-hover:scale-[1.06]">
            <ImageFrame src={heroImageUrl} imageId={pkg.heroImageId} alt={`${pkg.name} trek through ${destinationLabels[pkg.destination]} mountains`} destination={pkg.destination} loading={loading} sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" />
          </div>

          {/* Duration badge — top left */}
          <div className="absolute left-3 top-3 z-10 rounded-btn bg-deep px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white">
            {pkg.durationDays}D / {pkg.durationDays - 1}N
          </div>

          {/* Destination tag — top right */}
          <div className={`absolute right-3 top-3 z-10 rounded-btn px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white ${destColors[pkg.destination] ?? 'bg-forest/80'}`}>
            {destinationLabels[pkg.destination]}
          </div>

          {/* Promo ribbon — bottom left */}
          {pkg.isSeasonalPromo && pkg.promoLabel && (
            <div className="absolute bottom-3 left-3 z-10 rounded-btn bg-gold px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-deep">
              {pkg.promoLabel}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6">
          <h3 className="font-display text-xl leading-tight text-forest">{pkg.name}</h3>
          {pkg.tagline && (
            <p className="mt-2 line-clamp-2 text-[13px] font-light italic leading-relaxed text-trail">
              {pkg.tagline}
            </p>
          )}

          {/* Meta pills */}
          {pkg.highlights.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {pkg.highlights.slice(0, 3).map((h) => (
                <span
                  key={h}
                  className="rounded-btn bg-mist px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] text-trail"
                >
                  {h}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-forest/8 px-6 py-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-trail">Starting from</div>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-[22px] text-gold">₹{pkg.priceFrom.toLocaleString('en-IN')}</span>
              <span className="text-[11px] text-trail">/{pkg.pricePer}</span>
            </div>
          </div>
          <span className="rounded-btn bg-teal px-4 py-2 text-[10px] font-bold uppercase tracking-[0.1em] text-white transition-colors group-hover:bg-teal-light">
            View Details
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
