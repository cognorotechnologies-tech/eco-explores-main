/**
 * Property 11: AggregateRating Computation
 *
 * For any non-empty array of testimonial ratings (integers 1–5), the generated
 * `aggregateRating` object shall have:
 * - `ratingValue` equal to the arithmetic mean rounded to one decimal place
 * - `reviewCount` equal to the array length
 * - `bestRating` of 5
 * - `worstRating` of 1
 *
 * For an empty array, no `aggregateRating` property shall be present (returns undefined).
 *
 * **Validates: Requirements 8.1, 8.2, 8.3, 8.5**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { computeAggregateRating } from '@/lib/seo/aggregate-rating';

// --- Arbitraries ---

/** Generate a single rating integer between 1 and 5 */
const ratingArb = fc.integer({ min: 1, max: 5 });

/** Generate a non-empty array of ratings */
const nonEmptyRatingsArb = fc.array(ratingArb, { minLength: 1, maxLength: 100 });

/** Generate an empty array */
const emptyRatingsArb = fc.constant([] as number[]);

// --- Property Tests ---

describe('Property 11: AggregateRating Computation', () => {
  it('should return undefined for an empty ratings array', () => {
    const result = computeAggregateRating([]);
    expect(result).toBeUndefined();
  });

  it('should return an object with correct ratingValue (arithmetic mean rounded to 1 decimal)', () => {
    fc.assert(
      fc.property(nonEmptyRatingsArb, (ratings) => {
        const result = computeAggregateRating(ratings);

        expect(result).toBeDefined();

        // Compute expected mean rounded to 1 decimal place
        const sum = ratings.reduce((acc, r) => acc + r, 0);
        const expectedMean = Math.round((sum / ratings.length) * 10) / 10;

        expect(result!.ratingValue).toBe(expectedMean);
      }),
      { numRuns: 100 }
    );
  });

  it('should return reviewCount equal to the array length', () => {
    fc.assert(
      fc.property(nonEmptyRatingsArb, (ratings) => {
        const result = computeAggregateRating(ratings);

        expect(result).toBeDefined();
        expect(result!.reviewCount).toBe(ratings.length);
      }),
      { numRuns: 100 }
    );
  });

  it('should always have bestRating of 5 and worstRating of 1', () => {
    fc.assert(
      fc.property(nonEmptyRatingsArb, (ratings) => {
        const result = computeAggregateRating(ratings);

        expect(result).toBeDefined();
        expect(result!.bestRating).toBe(5);
        expect(result!.worstRating).toBe(1);
      }),
      { numRuns: 100 }
    );
  });

  it('should have @type of AggregateRating', () => {
    fc.assert(
      fc.property(nonEmptyRatingsArb, (ratings) => {
        const result = computeAggregateRating(ratings);

        expect(result).toBeDefined();
        expect(result!['@type']).toBe('AggregateRating');
      }),
      { numRuns: 100 }
    );
  });

  it('should produce ratingValue between 1.0 and 5.0 inclusive', () => {
    fc.assert(
      fc.property(nonEmptyRatingsArb, (ratings) => {
        const result = computeAggregateRating(ratings);

        expect(result).toBeDefined();
        expect(result!.ratingValue).toBeGreaterThanOrEqual(1.0);
        expect(result!.ratingValue).toBeLessThanOrEqual(5.0);
      }),
      { numRuns: 100 }
    );
  });
});
