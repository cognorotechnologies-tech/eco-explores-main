import type { TourPackage, TourJsonLd } from '@/lib/types';
import { destinationLabels } from '@/lib/data-labels';

export function generateTourJsonLd(pkg: TourPackage, imageUrl: string | null): TourJsonLd {
  const jsonLd: TourJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: pkg.name,
    description: pkg.description.slice(0, 300),
    touristType: pkg.category,
    offers: {
      '@type': 'Offer',
      price: pkg.priceFrom,
      priceCurrency: 'INR',
      availability: pkg.isActive
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
    provider: {
      '@type': 'Organization',
      name: 'EcoExplores',
      sameAs: process.env.NEXT_PUBLIC_SITE_URL || 'https://ecoexplores.com',
    },
  };

  // Conditionally include itinerary (only if non-empty)
  if (pkg.itinerary && pkg.itinerary.length > 0) {
    jsonLd.itinerary = {
      '@type': 'ItemList',
      itemListElement: pkg.itinerary.map((day, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: `Day ${day.day}: ${day.title}`,
        description: day.description,
      })),
    };
  }

  // Conditionally include image (only if valid URL)
  if (imageUrl) {
    jsonLd.image = imageUrl;
  }

  // Conditionally include temporalCoverage
  if (pkg.bestSeason && pkg.bestSeason.trim().length > 0) {
    jsonLd.temporalCoverage = pkg.bestSeason;
  }

  return jsonLd;
}

export function generateBreadcrumbJsonLd(pkg: TourPackage) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ecoexplores.com';
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${siteUrl}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Destinations',
        item: `${siteUrl}/destinations`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: destinationLabels[pkg.destination],
        item: `${siteUrl}/destinations/${pkg.destination === 'ladakh' ? 'leh-ladakh' : pkg.destination}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: pkg.name,
      },
    ],
  };
}
