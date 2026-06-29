/**
 * Property 9: FAQ JSON-LD Generation Validity
 * Property 10: FAQ Answer Content Correctness
 *
 * **Validates: Requirements 7.1, 7.2, 7.3, 7.5, 7.6**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { generateFaqJsonLd } from '@/lib/seo/faq-jsonld';
import type { TourPackage, Destination } from '@/lib/types';

// --- Arbitraries ---

/** Generate either a non-empty string or empty string to simulate present/absent fields */
const optionalStringArb = fc.oneof(
  fc.string({ minLength: 3, maxLength: 30 }).filter((s) => s.trim().length >= 3).map((s) => s.trim()),
  fc.constant('')
);

/** Generate either a positive number or 0 to simulate present/absent numeric fields */
const optionalPositiveIntArb = fc.oneof(
  fc.integer({ min: 1, max: 20 }),
  fc.constant(0)
);

/** Generate a non-empty inclusions array or empty array */
const inclusionsArb = fc.oneof(
  fc.array(
    fc.string({ minLength: 2, maxLength: 20 }).filter((s) => s.trim().length >= 2).map((s) => s.trim()),
    { minLength: 1, maxLength: 5 }
  ),
  fc.constant([] as string[])
);

/** Build a TourPackage with variable FAQ source fields */
const tourPackageArb = fc.record({
  bestSeason: optionalStringArb,
  inclusions: inclusionsArb,
  difficulty: optionalStringArb,
  groupSizeMin: optionalPositiveIntArb,
  groupSizeMax: optionalPositiveIntArb,
  durationDays: optionalPositiveIntArb,
}).map((rec) => ({
  id: 'test-id',
  name: 'Test Trek',
  slug: 'test-trek',
  destination: 'himachal' as Destination,
  category: 'trek' as const,
  priceFrom: 5000,
  pricePer: 'person' as const,
  tagline: 'Test tagline',
  description: 'A test description',
  itinerary: [],
  exclusions: [],
  highlights: [],
  heroImageId: '',
  imageIds: [],
  isActive: true,
  isFeatured: false,
  isSeasonalPromo: false,
  sortOrder: 0,
  ...rec,
} as TourPackage));

/** Build a TourPackage guaranteed to have ≥3 non-empty FAQ source fields */
const tourPackageWith3PlusFieldsArb = fc.record({
  bestSeason: fc.string({ minLength: 3, maxLength: 20 }).filter((s) => s.trim().length >= 3).map((s) => s.trim()),
  difficulty: fc.string({ minLength: 3, maxLength: 20 }).filter((s) => s.trim().length >= 3).map((s) => s.trim()),
  durationDays: fc.integer({ min: 1, max: 30 }),
  inclusions: fc.array(
    fc.string({ minLength: 2, maxLength: 20 }).filter((s) => s.trim().length >= 2).map((s) => s.trim()),
    { minLength: 1, maxLength: 5 }
  ),
  groupSizeMin: fc.integer({ min: 2, max: 8 }),
  groupSizeMax: fc.integer({ min: 8, max: 20 }),
}).map((rec) => ({
  id: 'test-id',
  name: 'Test Trek',
  slug: 'test-trek',
  destination: 'himachal' as Destination,
  category: 'trek' as const,
  priceFrom: 5000,
  pricePer: 'person' as const,
  tagline: 'Test tagline',
  description: 'A test description',
  itinerary: [],
  exclusions: [],
  highlights: [],
  heroImageId: '',
  imageIds: [],
  isActive: true,
  isFeatured: false,
  isSeasonalPromo: false,
  sortOrder: 0,
  ...rec,
} as TourPackage));

/** Count how many FAQ source fields are non-empty */
function countNonEmptyFields(pkg: TourPackage): number {
  let count = 0;
  if (pkg.bestSeason && pkg.bestSeason.trim().length > 0) count++;
  if (Array.isArray(pkg.inclusions) && pkg.inclusions.filter((i) => i && i.trim().length > 0).length > 0) count++;
  if (pkg.difficulty && pkg.difficulty.trim().length > 0) count++;
  if ((typeof pkg.groupSizeMin === 'number' && pkg.groupSizeMin > 0) ||
      (typeof pkg.groupSizeMax === 'number' && pkg.groupSizeMax > 0)) count++;
  if (typeof pkg.durationDays === 'number' && pkg.durationDays > 0) count++;
  return count;
}

// --- Property Tests ---

describe('Property 9: FAQ JSON-LD Generation Validity', () => {
  it('should return null when fewer than 3 source fields are non-empty', () => {
    fc.assert(
      fc.property(tourPackageArb, (pkg) => {
        const nonEmptyCount = countNonEmptyFields(pkg);
        const result = generateFaqJsonLd(pkg);

        if (nonEmptyCount < 3) {
          expect(result).toBeNull();
        }
      }),
      { numRuns: 100 }
    );
  });

  it('should return a valid FAQPage object with 3-6 Q&A pairs when ≥3 fields are non-empty', () => {
    fc.assert(
      fc.property(tourPackageWith3PlusFieldsArb, (pkg) => {
        const result = generateFaqJsonLd(pkg);

        // Should not be null since we have ≥3 fields
        expect(result).not.toBeNull();

        const faq = result as Record<string, unknown>;

        // @type must be FAQPage
        expect(faq['@type']).toBe('FAQPage');

        // mainEntity must be an array of 3-6 items
        const mainEntity = faq.mainEntity as Array<Record<string, unknown>>;
        expect(Array.isArray(mainEntity)).toBe(true);
        expect(mainEntity.length).toBeGreaterThanOrEqual(3);
        expect(mainEntity.length).toBeLessThanOrEqual(6);

        // Each item must have @type Question with name and acceptedAnswer
        for (const item of mainEntity) {
          expect(item['@type']).toBe('Question');
          expect(typeof item.name).toBe('string');
          expect((item.name as string).length).toBeGreaterThan(0);

          const answer = item.acceptedAnswer as Record<string, unknown>;
          expect(answer['@type']).toBe('Answer');
          expect(typeof answer.text).toBe('string');
          expect((answer.text as string).length).toBeGreaterThan(0);
        }
      }),
      { numRuns: 100 }
    );
  });

  it('should return FAQPage or null based on field count threshold', () => {
    fc.assert(
      fc.property(tourPackageArb, (pkg) => {
        const nonEmptyCount = countNonEmptyFields(pkg);
        const result = generateFaqJsonLd(pkg);

        if (nonEmptyCount >= 3) {
          expect(result).not.toBeNull();
          const faq = result as Record<string, unknown>;
          expect(faq['@type']).toBe('FAQPage');
        } else {
          expect(result).toBeNull();
        }
      }),
      { numRuns: 100 }
    );
  });
});

describe('Property 10: FAQ Answer Content Correctness', () => {
  it('should include bestSeason value in the corresponding answer text', () => {
    fc.assert(
      fc.property(tourPackageWith3PlusFieldsArb, (pkg) => {
        const result = generateFaqJsonLd(pkg);
        expect(result).not.toBeNull();

        const faq = result as Record<string, unknown>;
        const mainEntity = faq.mainEntity as Array<Record<string, unknown>>;

        // Find the bestSeason Q&A
        const seasonQA = mainEntity.find(
          (item) => (item.name as string).toLowerCase().includes('best season')
        );

        if (pkg.bestSeason && pkg.bestSeason.trim().length > 0) {
          expect(seasonQA).toBeDefined();
          const answer = seasonQA!.acceptedAnswer as Record<string, unknown>;
          expect(answer.text as string).toContain(pkg.bestSeason.trim());
        }
      }),
      { numRuns: 100 }
    );
  });

  it('should include difficulty value in the corresponding answer text', () => {
    fc.assert(
      fc.property(tourPackageWith3PlusFieldsArb, (pkg) => {
        const result = generateFaqJsonLd(pkg);
        expect(result).not.toBeNull();

        const faq = result as Record<string, unknown>;
        const mainEntity = faq.mainEntity as Array<Record<string, unknown>>;

        // Find the difficulty Q&A
        const difficultyQA = mainEntity.find(
          (item) => (item.name as string).toLowerCase().includes('difficulty')
        );

        if (pkg.difficulty && pkg.difficulty.trim().length > 0) {
          expect(difficultyQA).toBeDefined();
          const answer = difficultyQA!.acceptedAnswer as Record<string, unknown>;
          expect(answer.text as string).toContain(pkg.difficulty.trim());
        }
      }),
      { numRuns: 100 }
    );
  });

  it('should include durationDays value in the corresponding answer text', () => {
    fc.assert(
      fc.property(tourPackageWith3PlusFieldsArb, (pkg) => {
        const result = generateFaqJsonLd(pkg);
        expect(result).not.toBeNull();

        const faq = result as Record<string, unknown>;
        const mainEntity = faq.mainEntity as Array<Record<string, unknown>>;

        // Find the duration Q&A
        const durationQA = mainEntity.find(
          (item) => (item.name as string).toLowerCase().includes('how many days')
        );

        if (typeof pkg.durationDays === 'number' && pkg.durationDays > 0) {
          expect(durationQA).toBeDefined();
          const answer = durationQA!.acceptedAnswer as Record<string, unknown>;
          expect(answer.text as string).toContain(String(pkg.durationDays));
        }
      }),
      { numRuns: 100 }
    );
  });

  it('should include inclusions values in the corresponding answer text', () => {
    fc.assert(
      fc.property(tourPackageWith3PlusFieldsArb, (pkg) => {
        const result = generateFaqJsonLd(pkg);
        expect(result).not.toBeNull();

        const faq = result as Record<string, unknown>;
        const mainEntity = faq.mainEntity as Array<Record<string, unknown>>;

        // Find the inclusions Q&A
        const inclusionsQA = mainEntity.find(
          (item) => (item.name as string).toLowerCase().includes('included')
        );

        const validInclusions = pkg.inclusions.filter((i) => i && i.trim().length > 0);
        if (validInclusions.length > 0) {
          expect(inclusionsQA).toBeDefined();
          const answer = inclusionsQA!.acceptedAnswer as Record<string, unknown>;
          const answerText = answer.text as string;
          // Each inclusion should appear in the answer
          for (const inclusion of validInclusions) {
            expect(answerText).toContain(inclusion);
          }
        }
      }),
      { numRuns: 100 }
    );
  });
});
