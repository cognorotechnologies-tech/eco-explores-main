/**
 * Property 16: Offer Schema Conditional Generation
 *
 * For any combination of urgency settings and server time:
 * - If `urgency_enabled` is not "true", OR `urgency_headline` is empty,
 *   OR `urgency_deadline` represents a date in the past relative to server time,
 *   then `generateOfferJsonLd` shall return null.
 * - Otherwise it shall return an Offer object with:
 *   - `name` matching the headline
 *   - `validThrough` as an ISO 8601 date string matching the deadline
 *   - `availability` of "https://schema.org/LimitedAvailability"
 *   - `seller.name` of "EcoExplores"
 *
 * **Validates: Requirements 19.1, 19.2, 19.4, 19.5, 19.6**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { generateOfferJsonLd } from '@/lib/seo/offer-jsonld';

// --- Arbitraries ---

/** Generate a non-empty headline string */
const headlineArb = fc.string({ minLength: 3, maxLength: 60 })
  .filter((s) => s.trim().length >= 3)
  .map((s) => s.trim());

/** Generate a future date relative to a given server time */
const futureDateArb = (serverTime: Date) =>
  fc.integer({ min: 1, max: 365 * 24 * 60 * 60 * 1000 }) // 1ms to 1 year in the future
    .map((offset) => new Date(serverTime.getTime() + offset));

/** Generate a past date relative to a given server time */
const pastDateArb = (serverTime: Date) =>
  fc.integer({ min: 1, max: 365 * 24 * 60 * 60 * 1000 }) // 1ms to 1 year in the past
    .map((offset) => new Date(serverTime.getTime() - offset));

/** A fixed server time for consistent testing */
const SERVER_TIME = new Date('2025-06-15T12:00:00Z');

/** Generate valid settings that should produce an Offer */
const validSettingsArb = fc.record({
  headline: headlineArb,
  futureOffset: fc.integer({ min: 60000, max: 365 * 24 * 60 * 60 * 1000 }), // at least 1 minute in future
}).map((rec) => {
  const deadline = new Date(SERVER_TIME.getTime() + rec.futureOffset);
  return {
    settings: {
      urgency_enabled: 'true',
      urgency_headline: rec.headline,
      urgency_deadline: deadline.toISOString(),
    },
    expectedDeadline: deadline,
  };
});

/** Generate settings where urgency_enabled is not "true" */
const disabledSettingsArb = fc.record({
  enabled: fc.constantFrom('false', '', 'yes', '0', 'TRUE', 'True'),
  headline: headlineArb,
  futureOffset: fc.integer({ min: 60000, max: 365 * 24 * 60 * 60 * 1000 }),
}).map((rec) => {
  const deadline = new Date(SERVER_TIME.getTime() + rec.futureOffset);
  return {
    urgency_enabled: rec.enabled,
    urgency_headline: rec.headline,
    urgency_deadline: deadline.toISOString(),
  };
});

/** Generate settings with empty headline */
const emptyHeadlineSettingsArb = fc.record({
  headline: fc.constantFrom('', '   ', undefined as unknown as string),
  futureOffset: fc.integer({ min: 60000, max: 365 * 24 * 60 * 60 * 1000 }),
}).map((rec) => {
  const deadline = new Date(SERVER_TIME.getTime() + rec.futureOffset);
  const settings: Record<string, string> = {
    urgency_enabled: 'true',
    urgency_deadline: deadline.toISOString(),
  };
  if (rec.headline !== undefined) {
    settings.urgency_headline = rec.headline;
  }
  return settings;
});

/** Generate settings with past deadline */
const pastDeadlineSettingsArb = fc.record({
  headline: headlineArb,
  pastOffset: fc.integer({ min: 1, max: 365 * 24 * 60 * 60 * 1000 }),
}).map((rec) => {
  const deadline = new Date(SERVER_TIME.getTime() - rec.pastOffset);
  return {
    urgency_enabled: 'true',
    urgency_headline: rec.headline,
    urgency_deadline: deadline.toISOString(),
  };
});

// --- Property Tests ---

describe('Property 16: Offer Schema Conditional Generation', () => {
  it('should return null when urgency_enabled is not "true"', () => {
    fc.assert(
      fc.property(disabledSettingsArb, (settings) => {
        const result = generateOfferJsonLd(settings, SERVER_TIME);
        expect(result).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it('should return null when urgency_headline is empty or missing', () => {
    fc.assert(
      fc.property(emptyHeadlineSettingsArb, (settings) => {
        const result = generateOfferJsonLd(settings, SERVER_TIME);
        expect(result).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it('should return null when urgency_deadline is in the past', () => {
    fc.assert(
      fc.property(pastDeadlineSettingsArb, (settings) => {
        const result = generateOfferJsonLd(settings, SERVER_TIME);
        expect(result).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it('should return a valid Offer object when all conditions are met', () => {
    fc.assert(
      fc.property(validSettingsArb, ({ settings, expectedDeadline }) => {
        const result = generateOfferJsonLd(settings, SERVER_TIME);

        expect(result).not.toBeNull();

        const offer = result as Record<string, unknown>;

        // @type must be Offer
        expect(offer['@type']).toBe('Offer');

        // name must match the headline
        expect(offer.name).toBe(settings.urgency_headline);

        // validThrough must be an ISO 8601 date string matching the deadline
        expect(offer.validThrough).toBe(expectedDeadline.toISOString());

        // availability must be LimitedAvailability
        expect(offer.availability).toBe('https://schema.org/LimitedAvailability');

        // seller.name must be EcoExplores
        const seller = offer.seller as Record<string, unknown>;
        expect(seller.name).toBe('EcoExplores');
      }),
      { numRuns: 100 }
    );
  });

  it('should include @context schema.org in valid offers', () => {
    fc.assert(
      fc.property(validSettingsArb, ({ settings }) => {
        const result = generateOfferJsonLd(settings, SERVER_TIME);

        expect(result).not.toBeNull();
        const offer = result as Record<string, unknown>;
        expect(offer['@context']).toBe('https://schema.org');
      }),
      { numRuns: 100 }
    );
  });
});
