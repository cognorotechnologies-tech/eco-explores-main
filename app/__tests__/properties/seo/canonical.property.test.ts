/**
 * Property 8: Canonical URL Normalization
 *
 * For any path string (potentially containing uppercase characters, query parameters,
 * hash fragments, or trailing slashes), `generateCanonicalUrl` shall return a
 * fully-qualified URL that:
 * - starts with NEXT_PUBLIC_SITE_URL
 * - contains no double slashes after the protocol
 * - uses only lowercase path characters
 * - contains no query parameters or hash fragments
 * - has no trailing slash (except root "/")
 *
 * **Validates: Requirements 6.1, 6.2, 6.3, 6.4**
 */

import { describe, it, expect, beforeAll } from 'vitest';
import * as fc from 'fast-check';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

const SITE_URL = 'https://ecoexplores.com';

beforeAll(() => {
  process.env.NEXT_PUBLIC_SITE_URL = SITE_URL;
});

// --- Arbitraries (fast-check v4 compatible) ---

/** Generate a single character from a given character set */
const charFrom = (chars: string) =>
  fc.integer({ min: 0, max: chars.length - 1 }).map((i) => chars[i]);

const ALPHA_NUM_DASH_UNDERSCORE = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';
const LOWER_ALPHA = 'abcdefghijklmnopqrstuvwxyz';
const ALPHA_NUM = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const UPPER_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ALPHA_NUM_DASH = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
const LOWER_ALPHA_NUM_DASH = 'abcdefghijklmnopqrstuvwxyz0123456789-';

/** Build a string from an array of characters */
const stringFrom = (chars: string, opts: { minLength: number; maxLength: number }) =>
  fc.array(charFrom(chars), { minLength: opts.minLength, maxLength: opts.maxLength }).map((arr) => arr.join(''));

/** Generate a path segment with possible uppercase letters and slashes */
const pathSegment = fc.array(
  fc.oneof(charFrom(ALPHA_NUM_DASH_UNDERSCORE), fc.constant('/')),
  { minLength: 0, maxLength: 30 },
).map((arr) => arr.join(''));

/** Generate query parameters like ?key=value&key2=value2 */
const queryParams = fc.array(
  fc.tuple(
    stringFrom(LOWER_ALPHA, { minLength: 1, maxLength: 10 }),
    stringFrom(ALPHA_NUM, { minLength: 1, maxLength: 15 }),
  ),
  { minLength: 1, maxLength: 4 },
).map((pairs) => '?' + pairs.map(([k, v]) => `${k}=${v}`).join('&'));

/** Generate hash fragments like #section */
const hashFragment = stringFrom(ALPHA_NUM_DASH, { minLength: 1, maxLength: 15 })
  .map((s) => '#' + s);

/** Generate trailing slashes */
const trailingSlashes = fc.nat({ max: 4 }).map((n) => '/'.repeat(n));

/** Generate a full arbitrary path that may include uppercase, query, hash, trailing slashes, double slashes */
const arbitraryPath = fc.tuple(
  fc.constant('/'),
  pathSegment,
  fc.oneof(fc.constant(''), trailingSlashes),
  fc.oneof(fc.constant(''), queryParams),
  fc.oneof(fc.constant(''), hashFragment),
).map(([slash, segment, trailing, query, hash]) => `${slash}${segment}${trailing}${query}${hash}`);

// --- Property Test ---

describe('Property 8: Canonical URL Normalization', () => {
  it('should produce a valid canonical URL for any arbitrary path', () => {
    fc.assert(
      fc.property(arbitraryPath, (path) => {
        const result = generateCanonicalUrl(path);

        // 1. Starts with the configured NEXT_PUBLIC_SITE_URL
        expect(result.startsWith(SITE_URL)).toBe(true);

        // 2. After the protocol (https://), contains no double slashes
        const afterProtocol = result.slice('https://'.length);
        expect(afterProtocol).not.toMatch(/\/\//);

        // 3. Path portion is all lowercase
        const pathPortion = result.slice(SITE_URL.length);
        expect(pathPortion).toBe(pathPortion.toLowerCase());

        // 4. Contains no ? or # characters
        expect(result).not.toContain('?');
        expect(result).not.toContain('#');

        // 5. Does not end with / (unless the path is exactly "/")
        if (pathPortion === '/') {
          expect(result).toBe(`${SITE_URL}/`);
        } else {
          expect(result.endsWith('/')).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('should handle paths with uppercase characters by lowercasing them', () => {
    fc.assert(
      fc.property(
        stringFrom(UPPER_ALPHA, { minLength: 1, maxLength: 20 }),
        (upperPath) => {
          const result = generateCanonicalUrl('/' + upperPath);
          const pathPortion = result.slice(SITE_URL.length);
          expect(pathPortion).toBe(pathPortion.toLowerCase());
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should strip query parameters from any path', () => {
    fc.assert(
      fc.property(
        fc.tuple(pathSegment, queryParams),
        ([segment, query]) => {
          const result = generateCanonicalUrl('/' + segment + query);
          expect(result).not.toContain('?');
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should strip hash fragments from any path', () => {
    fc.assert(
      fc.property(
        fc.tuple(pathSegment, hashFragment),
        ([segment, hash]) => {
          const result = generateCanonicalUrl('/' + segment + hash);
          expect(result).not.toContain('#');
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should remove double slashes from any path', () => {
    fc.assert(
      fc.property(
        fc.array(
          stringFrom(LOWER_ALPHA_NUM_DASH, { minLength: 1, maxLength: 10 }),
          { minLength: 1, maxLength: 5 },
        ),
        fc.nat({ max: 3 }),
        (segments, extraSlashes) => {
          // Build a path with intentional double slashes
          const path = '/' + segments.join('/' + '/'.repeat(extraSlashes + 1));
          const result = generateCanonicalUrl(path);
          const afterProtocol = result.slice('https://'.length);
          expect(afterProtocol).not.toMatch(/\/\//);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should handle root path correctly', () => {
    const result = generateCanonicalUrl('/');
    expect(result).toBe(`${SITE_URL}/`);
  });

  it('should handle mixed combinations of uppercase, query, hash, and trailing slashes', () => {
    fc.assert(
      fc.property(
        fc.tuple(
          stringFrom(ALPHA_NUM_DASH, { minLength: 1, maxLength: 15 }),
          trailingSlashes,
          fc.oneof(fc.constant(''), queryParams),
          fc.oneof(fc.constant(''), hashFragment),
        ),
        ([segment, trailing, query, hash]) => {
          const path = '/' + segment + trailing + query + hash;
          const result = generateCanonicalUrl(path);

          // All assertions combined
          expect(result.startsWith(SITE_URL)).toBe(true);
          const afterProtocol = result.slice('https://'.length);
          expect(afterProtocol).not.toMatch(/\/\//);
          const pathPortion = result.slice(SITE_URL.length);
          expect(pathPortion).toBe(pathPortion.toLowerCase());
          expect(result).not.toContain('?');
          expect(result).not.toContain('#');
          if (pathPortion !== '/') {
            expect(result.endsWith('/')).toBe(false);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
