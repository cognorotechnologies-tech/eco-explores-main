import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { generateLocalBusinessJsonLd } from '@/lib/seo/local-business-jsonld';

// Feature: seo-analytics-growth, Property 12: LocalBusiness Schema Completeness
// **Validates: Requirements 9.2, 9.3, 9.6**

/**
 * Arbitrary that produces either a non-empty string, an empty string, or undefined (missing key).
 * This models the three states a settings value can be in.
 */
const settingValueArb = fc.oneof(
  fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0), // non-empty
  fc.constant(''),           // empty
  fc.constant('   '),        // whitespace-only
  fc.constant(undefined as unknown as string) // missing (will be omitted from map)
);

/**
 * Builds a settings map with random combinations of present/empty/missing keys.
 */
const settingsArb = fc.record(
  {
    contact_phone: settingValueArb,
    contact_email: settingValueArb,
    contact_address: settingValueArb,
    business_latitude: settingValueArb,
    business_longitude: settingValueArb,
  },
  { requiredKeys: [] }
).map((rec) => {
  // Remove undefined entries to simulate missing keys
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(rec)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
});

function isNonEmpty(value: string | undefined): boolean {
  return value !== undefined && value.trim().length > 0;
}

describe('Property 12: LocalBusiness Schema Completeness', () => {
  it('non-empty contact_phone appears as telephone; empty/missing results in omission', () => {
    fc.assert(
      fc.property(settingsArb, (settings) => {
        const result = generateLocalBusinessJsonLd(settings) as Record<string, unknown>;

        if (isNonEmpty(settings.contact_phone)) {
          expect(result).toHaveProperty('telephone');
          expect(result.telephone).toContain(settings.contact_phone!.trim());
        } else {
          expect(result).not.toHaveProperty('telephone');
        }
      }),
      { numRuns: 100 }
    );
  });

  it('non-empty contact_email appears as email; empty/missing results in omission', () => {
    fc.assert(
      fc.property(settingsArb, (settings) => {
        const result = generateLocalBusinessJsonLd(settings) as Record<string, unknown>;

        if (isNonEmpty(settings.contact_email)) {
          expect(result).toHaveProperty('email');
          expect(result.email).toContain(settings.contact_email!.trim());
        } else {
          expect(result).not.toHaveProperty('email');
        }
      }),
      { numRuns: 100 }
    );
  });

  it('non-empty contact_address results in address property; empty/missing results in omission', () => {
    fc.assert(
      fc.property(settingsArb, (settings) => {
        const result = generateLocalBusinessJsonLd(settings) as Record<string, unknown>;

        if (isNonEmpty(settings.contact_address)) {
          expect(result).toHaveProperty('address');
        } else {
          expect(result).not.toHaveProperty('address');
        }
      }),
      { numRuns: 100 }
    );
  });

  it('both business_latitude and business_longitude non-empty results in geo property; otherwise omitted', () => {
    fc.assert(
      fc.property(settingsArb, (settings) => {
        const result = generateLocalBusinessJsonLd(settings) as Record<string, unknown>;

        if (isNonEmpty(settings.business_latitude) && isNonEmpty(settings.business_longitude)) {
          expect(result).toHaveProperty('geo');
        } else {
          expect(result).not.toHaveProperty('geo');
        }
      }),
      { numRuns: 100 }
    );
  });

  it('output never contains empty string values for telephone, email, address, or geo', () => {
    fc.assert(
      fc.property(settingsArb, (settings) => {
        const result = generateLocalBusinessJsonLd(settings) as Record<string, unknown>;

        if ('telephone' in result) {
          expect(result.telephone).not.toBe('');
        }
        if ('email' in result) {
          expect(result.email).not.toBe('');
        }
        if ('address' in result) {
          const addr = result.address as Record<string, unknown>;
          expect(addr.streetAddress).not.toBe('');
        }
        if ('geo' in result) {
          const geo = result.geo as Record<string, unknown>;
          expect(geo.latitude).not.toBe('');
          expect(geo.longitude).not.toBe('');
        }
      }),
      { numRuns: 100 }
    );
  });
});
