import type { TourPackage } from '@/lib/types';

/**
 * Generates FAQ structured data (JSON-LD) for a tour package page.
 * Returns null if fewer than 3 source fields have non-empty values.
 *
 * Source fields: bestSeason, inclusions, difficulty, groupSize (min/max), durationDays
 * groupSizeMin and groupSizeMax count as ONE field (group size).
 */
export function generateFaqJsonLd(pkg: TourPackage): object | null {
  const qaPairs: { question: string; answer: string }[] = [];

  // bestSeason
  if (pkg.bestSeason && pkg.bestSeason.trim().length > 0) {
    qaPairs.push({
      question: 'What is the best season for this trek?',
      answer: `The best season to enjoy this trek is ${pkg.bestSeason.trim()}.`,
    });
  }

  // inclusions (string[] or string)
  const inclusions = Array.isArray(pkg.inclusions)
    ? pkg.inclusions.filter((i) => i && i.trim().length > 0)
    : typeof pkg.inclusions === 'string' && (pkg.inclusions as string).trim().length > 0
      ? [(pkg.inclusions as string).trim()]
      : [];

  if (inclusions.length > 0) {
    qaPairs.push({
      question: 'What is included in this package?',
      answer: `This package includes ${inclusions.join(', ')}.`,
    });
  }

  // difficulty
  if (pkg.difficulty && pkg.difficulty.trim().length > 0) {
    qaPairs.push({
      question: 'What is the difficulty level of this trek?',
      answer: `The difficulty level of this trek is ${pkg.difficulty.trim()}.`,
    });
  }

  // groupSizeMin / groupSizeMax (count as ONE field)
  const hasGroupSize =
    (typeof pkg.groupSizeMin === 'number' && pkg.groupSizeMin > 0) ||
    (typeof pkg.groupSizeMax === 'number' && pkg.groupSizeMax > 0);

  if (hasGroupSize) {
    const min = pkg.groupSizeMin;
    const max = pkg.groupSizeMax;
    let sizeText: string;

    if (min > 0 && max > 0) {
      sizeText = `${min} to ${max} people`;
    } else if (min > 0) {
      sizeText = `a minimum of ${min} people`;
    } else {
      sizeText = `up to ${max} people`;
    }

    qaPairs.push({
      question: 'What is the group size for this trek?',
      answer: `The recommended group size for this trek is ${sizeText}.`,
    });
  }

  // durationDays
  if (typeof pkg.durationDays === 'number' && pkg.durationDays > 0) {
    qaPairs.push({
      question: 'How many days is this trek?',
      answer: `This trek spans ${pkg.durationDays} day${pkg.durationDays === 1 ? '' : 's'}.`,
    });
  }

  // Return null if fewer than 3 fields are non-empty
  if (qaPairs.length < 3) {
    return null;
  }

  // Limit to 6 Q&A pairs maximum
  const finalPairs = qaPairs.slice(0, 6);

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: finalPairs.map((pair) => ({
      '@type': 'Question',
      name: pair.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: pair.answer,
      },
    })),
  };
}
