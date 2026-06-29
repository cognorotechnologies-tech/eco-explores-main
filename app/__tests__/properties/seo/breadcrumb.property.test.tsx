/**
 * Property 13: Breadcrumb Consistency
 *
 * For any array of BreadcrumbItems, the generated BreadcrumbList JSON-LD shall have
 * the same number of `itemListElement` entries as the visible breadcrumb items,
 * with matching `name` values in the same positional order, and each item's URL
 * (except the last) shall match the corresponding visible link's `href`.
 *
 * **Validates: Requirements 10.2, 10.4**
 */

import { describe, it, expect, beforeAll } from 'vitest';
import * as fc from 'fast-check';
import { render } from '@testing-library/react';
import { BreadcrumbNav, BreadcrumbItem } from '@/components/seo/BreadcrumbNav';

const SITE_URL = 'https://ecoexplores.com';

beforeAll(() => {
  process.env.NEXT_PUBLIC_SITE_URL = SITE_URL;
});

// --- Arbitraries ---

const LABEL_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';
const PATH_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789-';

const charFrom = (chars: string) =>
  fc.integer({ min: 0, max: chars.length - 1 }).map((i) => chars[i]);

const stringFrom = (chars: string, opts: { minLength: number; maxLength: number }) =>
  fc.array(charFrom(chars), { minLength: opts.minLength, maxLength: opts.maxLength }).map((arr) => arr.join(''));

/** Generate a valid breadcrumb label (non-empty) */
const labelArb = stringFrom(LABEL_CHARS, { minLength: 1, maxLength: 30 });

/** Generate a valid path segment */
const pathSegmentArb = stringFrom(PATH_CHARS, { minLength: 1, maxLength: 15 });

/** Generate a breadcrumb href (starts with /) */
const hrefArb = fc.array(pathSegmentArb, { minLength: 1, maxLength: 4 })
  .map((segments) => '/' + segments.join('/'));

/**
 * Generate a valid BreadcrumbItem array:
 * - At least 1 item
 * - All items except the last have an href
 * - The last item has no href (current page)
 */
const breadcrumbItemsArb = fc.tuple(
  fc.array(
    fc.tuple(labelArb, hrefArb).map(([label, href]): BreadcrumbItem => ({ label, href })),
    { minLength: 0, maxLength: 5 }
  ),
  labelArb,
).map(([preceding, lastLabel]): BreadcrumbItem[] => [
  ...preceding,
  { label: lastLabel }, // last item has no href
]);

// --- Property Tests ---

describe('Property 13: Breadcrumb Consistency', () => {
  it('JSON-LD itemListElement count matches visible breadcrumb items count', () => {
    fc.assert(
      fc.property(breadcrumbItemsArb, (items) => {
        const { container } = render(<BreadcrumbNav items={items} />);

        // Extract JSON-LD
        const scriptTag = container.querySelector('script[type="application/ld+json"]');
        expect(scriptTag).not.toBeNull();

        const jsonLd = JSON.parse(scriptTag!.textContent || '{}');
        expect(jsonLd['@type']).toBe('BreadcrumbList');
        expect(jsonLd.itemListElement).toHaveLength(items.length);
      }),
      { numRuns: 100 },
    );
  });

  it('JSON-LD item names match visible breadcrumb labels in positional order', () => {
    fc.assert(
      fc.property(breadcrumbItemsArb, (items) => {
        const { container } = render(<BreadcrumbNav items={items} />);

        // Extract JSON-LD
        const scriptTag = container.querySelector('script[type="application/ld+json"]');
        const jsonLd = JSON.parse(scriptTag!.textContent || '{}');

        // Verify names match in order
        for (let i = 0; i < items.length; i++) {
          expect(jsonLd.itemListElement[i].name).toBe(items[i].label);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('JSON-LD item URLs match visible link hrefs for all items except the last', () => {
    fc.assert(
      fc.property(breadcrumbItemsArb, (items) => {
        const { container } = render(<BreadcrumbNav items={items} />);

        // Extract JSON-LD
        const scriptTag = container.querySelector('script[type="application/ld+json"]');
        const jsonLd = JSON.parse(scriptTag!.textContent || '{}');

        // Verify URLs match for items with href (all except last)
        for (let i = 0; i < items.length - 1; i++) {
          const expectedUrl = `${SITE_URL}${items[i].href}`;
          expect(jsonLd.itemListElement[i].item).toBe(expectedUrl);
        }

        // Last item should not have an item URL
        const lastElement = jsonLd.itemListElement[items.length - 1];
        expect(lastElement.item).toBeUndefined();
      }),
      { numRuns: 100 },
    );
  });

  it('visible breadcrumb renders links for all items except the last', () => {
    fc.assert(
      fc.property(breadcrumbItemsArb, (items) => {
        const { container } = render(<BreadcrumbNav items={items} />);

        const nav = container.querySelector('nav[aria-label="Breadcrumb"]');
        expect(nav).not.toBeNull();

        const listItems = nav!.querySelectorAll('li');
        expect(listItems).toHaveLength(items.length);

        // All items except last should have a link
        for (let i = 0; i < items.length - 1; i++) {
          const link = listItems[i].querySelector('a');
          expect(link).not.toBeNull();
          expect(link!.getAttribute('href')).toBe(items[i].href);
          expect(link!.textContent).toBe(items[i].label);
        }

        // Last item should be plain text (no link)
        const lastLi = listItems[items.length - 1];
        const lastLink = lastLi.querySelector('a');
        expect(lastLink).toBeNull();
        const lastSpan = lastLi.querySelector('span[aria-current="page"]');
        expect(lastSpan).not.toBeNull();
        expect(lastSpan!.textContent).toBe(items[items.length - 1].label);
      }),
      { numRuns: 100 },
    );
  });

  it('JSON-LD positions are sequential starting from 1', () => {
    fc.assert(
      fc.property(breadcrumbItemsArb, (items) => {
        const { container } = render(<BreadcrumbNav items={items} />);

        const scriptTag = container.querySelector('script[type="application/ld+json"]');
        const jsonLd = JSON.parse(scriptTag!.textContent || '{}');

        for (let i = 0; i < items.length; i++) {
          expect(jsonLd.itemListElement[i].position).toBe(i + 1);
        }
      }),
      { numRuns: 100 },
    );
  });
});
