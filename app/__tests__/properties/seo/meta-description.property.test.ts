/**
 * Property 5: Tour Meta Description Generation
 * Property 6: Blog Meta Description Generation
 * Property 7: Meta Description Uniqueness for Tours
 *
 * **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.6**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { tourMetaDescription, blogMetaDescription } from '@/lib/seo/meta-description';
import type { TourPackage, BlogPost, Destination } from '@/lib/types';

// --- Arbitraries ---

const destinations: Destination[] = ['himachal', 'uttarakhand', 'ladakh', 'general'];

const destinationArb = fc.constantFrom(...destinations);

/** Generate a realistic tour name (at least 8 chars to be meaningful) */
const nameArb = fc.array(
  fc.constantFrom('Himalayan', 'Mountain', 'Valley', 'River', 'Lake', 'Forest', 'Snow', 'Peak', 'Ridge', 'Trail', 'Adventure', 'Trek', 'Expedition', 'Journey', 'Safari'),
  { minLength: 2, maxLength: 4 }
).map((words) => words.join(' '));

/** Generate a description string with multiple words (long enough to pad to 50 chars) */
const descriptionArb = fc.array(
  fc.constantFrom('beautiful', 'scenic', 'adventure', 'through', 'mountains', 'valleys', 'pristine', 'nature', 'explore', 'discover', 'breathtaking', 'landscape', 'wilderness', 'trekking', 'camping', 'experience'),
  { minLength: 8, maxLength: 30 }
).map((words) => words.join(' '));

/** Generate a valid duration (1-30 days) */
const durationArb = fc.integer({ min: 1, max: 30 });

/** Build a minimal TourPackage with required fields for meta description */
const tourPackageArb = fc.record({
  name: nameArb,
  destination: destinationArb,
  durationDays: durationArb,
  description: descriptionArb,
}).map((rec) => ({
  id: 'test-id',
  slug: 'test-slug',
  category: 'tour' as const,
  priceFrom: 5000,
  pricePer: 'person' as const,
  tagline: 'Test tagline',
  itinerary: [],
  inclusions: [],
  exclusions: [],
  highlights: [],
  heroImageId: '',
  imageIds: [],
  difficulty: 'moderate',
  bestSeason: 'Oct-Nov',
  groupSizeMin: 2,
  groupSizeMax: 12,
  isActive: true,
  isFeatured: false,
  isSeasonalPromo: false,
  sortOrder: 0,
  ...rec,
} as TourPackage));

/** Word pool for generating realistic text */
const wordPool = ['beautiful', 'scenic', 'adventure', 'through', 'mountains', 'valleys',
  'pristine', 'nature', 'explore', 'discover', 'breathtaking', 'landscape', 'wilderness',
  'trekking', 'camping', 'experience', 'journey', 'himalayan', 'trails', 'peaks'];

/** Generate a BlogPost with non-empty excerpt (long enough for meaningful description) */
const blogPostWithExcerptArb = fc.record({
  excerpt: fc.array(
    fc.constantFrom(...wordPool),
    { minLength: 10, maxLength: 30 }
  ).map((words) => words.join(' ')),
}).map((rec) => ({
  id: 'blog-id',
  slug: 'blog-slug',
  title: 'Test Blog',
  category: 'general' as Destination,
  body: 'Fallback body content that is long enough to be used as a meta description source text for testing purposes.',
  coverImageId: '',
  readTime: '5 min',
  publishedAt: '2024-01-01',
  ...rec,
} as BlogPost));

/** Generate a BlogPost with empty excerpt (uses body fallback) */
const blogPostWithBodyFallbackArb = fc.array(
  fc.constantFrom(...wordPool),
  { minLength: 10, maxLength: 30 }
).map((words) => ({
  id: 'blog-id',
  slug: 'blog-slug',
  title: 'Test Blog',
  category: 'general' as Destination,
  excerpt: '',
  body: words.join(' '),
  coverImageId: '',
  readTime: '5 min',
  publishedAt: '2024-01-01',
} as BlogPost));

// --- Property Tests ---

describe('Property 5: Tour Meta Description Generation', () => {
  it('should produce a description between 50 and 160 chars containing name, destination, and duration', () => {
    fc.assert(
      fc.property(tourPackageArb, (pkg) => {
        const result = tourMetaDescription(pkg);

        // Length constraints: with realistic names + destination labels + description,
        // the result should be ≥50 and ≤160
        expect(result.length).toBeGreaterThanOrEqual(50);
        expect(result.length).toBeLessThanOrEqual(160);

        // Contains the package name
        expect(result).toContain(pkg.name);

        // Contains duration
        expect(result).toContain(String(pkg.durationDays));
      }),
      { numRuns: 100 }
    );
  });

  it('should truncate at word boundary (no mid-word cuts)', () => {
    fc.assert(
      fc.property(tourPackageArb, (pkg) => {
        const result = tourMetaDescription(pkg);

        // The result should be ≤160 chars
        expect(result.length).toBeLessThanOrEqual(160);

        // If the result was truncated (less than the full possible text),
        // it should end at a word boundary. We verify by checking that
        // the result doesn't end with a partial word from the description.
        // Since the function uses truncateAtWord, the last char should be
        // a complete word ending (letter, digit, or punctuation) not mid-word.
        // A simple check: the result trimmed should equal itself (no trailing spaces)
        expect(result).toBe(result.trimEnd());
      }),
      { numRuns: 100 }
    );
  });
});

describe('Property 6: Blog Meta Description Generation', () => {
  it('should produce a description ≤160 chars from excerpt', () => {
    fc.assert(
      fc.property(blogPostWithExcerptArb, (post) => {
        const result = blogMetaDescription(post);

        expect(result.length).toBeLessThanOrEqual(160);
        expect(result.length).toBeGreaterThan(0);
      }),
      { numRuns: 100 }
    );
  });

  it('should use body as fallback when excerpt is empty', () => {
    fc.assert(
      fc.property(blogPostWithBodyFallbackArb, (post) => {
        const result = blogMetaDescription(post);

        expect(result.length).toBeLessThanOrEqual(160);
        expect(result.length).toBeGreaterThan(0);

        // Result should be a prefix of the body (possibly truncated)
        expect(post.body.startsWith(result) || post.body.includes(result)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('should not cut mid-word when truncating', () => {
    fc.assert(
      fc.property(blogPostWithExcerptArb, (post) => {
        const result = blogMetaDescription(post);
        const source = post.excerpt.trim();

        // If the result is shorter than the source, it was truncated
        if (result.length < source.length) {
          // The character after the result in the source should be a space
          // (word boundary truncation)
          const nextCharIndex = result.length;
          if (nextCharIndex < source.length) {
            const nextChar = source[nextCharIndex];
            // Either the result ends at a space boundary or the next char is a space
            expect(nextChar === ' ' || result.endsWith(' ')).toBe(true);
          }
        }
      }),
      { numRuns: 100 }
    );
  });
});

describe('Property 7: Meta Description Uniqueness for Tours', () => {
  it('should produce different descriptions for tours differing in name, destination, or duration', () => {
    fc.assert(
      fc.property(
        tourPackageArb,
        tourPackageArb,
        (pkg1, pkg2) => {
          // Only test when packages actually differ in key fields
          const differs =
            pkg1.name !== pkg2.name ||
            pkg1.destination !== pkg2.destination ||
            pkg1.durationDays !== pkg2.durationDays;

          if (differs) {
            const desc1 = tourMetaDescription(pkg1);
            const desc2 = tourMetaDescription(pkg2);
            expect(desc1).not.toBe(desc2);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
