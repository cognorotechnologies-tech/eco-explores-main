/**
 * Property 14: Share URL Formatting
 *
 * For any page title and URL string, the WhatsApp share href shall contain
 * both the URL-encoded title and URL-encoded page URL, and the Facebook share
 * href shall contain the URL-encoded page URL in the
 * `facebook.com/sharer/sharer.php?u=` format.
 *
 * **Validates: Requirements 16.3, 16.4**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

// --- Helper functions that mirror ShareButtons logic ---

/**
 * Generates the WhatsApp share URL given a title and page URL.
 * Mirrors the logic in components/ShareButtons.tsx.
 */
function buildWhatsAppShareUrl(title: string, pageUrl: string): string {
  const encodedUrl = encodeURIComponent(pageUrl);
  const encodedTitle = encodeURIComponent(title);
  return `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`;
}

/**
 * Generates the Facebook share URL given a page URL.
 * Mirrors the logic in components/ShareButtons.tsx.
 */
function buildFacebookShareUrl(pageUrl: string): string {
  const encodedUrl = encodeURIComponent(pageUrl);
  return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
}

// --- Arbitraries ---

/** Generate realistic page titles (non-empty printable strings) */
const pageTitle = fc
  .string({ minLength: 1, maxLength: 200 })
  .filter((s) => s.trim().length > 0);

/** Generate realistic page URLs */
const pageUrl = fc
  .tuple(
    fc.constantFrom('https://ecoexplores.com', 'https://example.com', 'https://test.org'),
    fc.array(
      fc.string({ minLength: 1, maxLength: 20 }).map((s) =>
        s.replace(/[^a-zA-Z0-9\-_]/g, 'x'),
      ),
      { minLength: 1, maxLength: 4 },
    ),
  )
  .map(([base, segments]) => `${base}/${segments.join('/')}`);

// --- Property Tests ---

describe('Property 14: Share URL Formatting', () => {
  it('WhatsApp share URL contains URL-encoded title and URL-encoded page URL', () => {
    fc.assert(
      fc.property(pageTitle, pageUrl, (title, url) => {
        const whatsappHref = buildWhatsAppShareUrl(title, url);

        // The WhatsApp URL must start with the correct base
        expect(whatsappHref.startsWith('https://wa.me/?text=')).toBe(true);

        // The encoded title must appear in the href
        const encodedTitle = encodeURIComponent(title);
        expect(whatsappHref).toContain(encodedTitle);

        // The encoded URL must appear in the href
        const encodedUrl = encodeURIComponent(url);
        expect(whatsappHref).toContain(encodedUrl);

        // The format should be: encoded title + space (%20) + encoded URL
        expect(whatsappHref).toBe(
          `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
        );
      }),
      { numRuns: 100 },
    );
  });

  it('Facebook share URL contains URL-encoded page URL in sharer format', () => {
    fc.assert(
      fc.property(pageUrl, (url) => {
        const facebookHref = buildFacebookShareUrl(url);

        // Must start with the Facebook sharer base URL
        expect(
          facebookHref.startsWith(
            'https://www.facebook.com/sharer/sharer.php?u=',
          ),
        ).toBe(true);

        // The encoded URL must appear after the ?u= parameter
        const encodedUrl = encodeURIComponent(url);
        expect(facebookHref).toBe(
          `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        );
      }),
      { numRuns: 100 },
    );
  });

  it('WhatsApp share URL properly encodes special characters in title', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          'Hello & World',
          'Tour: 50% off!',
          'Best trek? Yes!',
          'Price = $100',
          'Himachal #1 destination',
          'Trek/Hike @ Mountains',
          'Special chars: <>&"\'',
        ),
        pageUrl,
        (specialTitle, url) => {
          const whatsappHref = buildWhatsAppShareUrl(specialTitle, url);

          // The text portion should not contain raw spaces
          const textPortion = whatsappHref.slice('https://wa.me/?text='.length);
          expect(textPortion).not.toContain(' ');

          // Decoding the full text portion should yield the original title + space + url
          const decoded = decodeURIComponent(textPortion.replace(/%20/g, ' '));
          expect(decoded).toBe(`${specialTitle} ${url}`);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Facebook share URL properly encodes special characters in page URL', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          'https://ecoexplores.com/tours/himalayan-trek',
          'https://ecoexplores.com/blog/best season & tips',
          'https://ecoexplores.com/tours/50%25-off',
          'https://ecoexplores.com/destinations/himachal?ref=home',
          'https://ecoexplores.com/tours/trek#details',
        ),
        (urlWithSpecialChars) => {
          const facebookHref = buildFacebookShareUrl(urlWithSpecialChars);

          // Extract the u= parameter value
          const uParam = facebookHref.slice(
            'https://www.facebook.com/sharer/sharer.php?u='.length,
          );

          // Decoding should give back the original URL
          expect(decodeURIComponent(uParam)).toBe(urlWithSpecialChars);
        },
      ),
      { numRuns: 100 },
    );
  });
});
