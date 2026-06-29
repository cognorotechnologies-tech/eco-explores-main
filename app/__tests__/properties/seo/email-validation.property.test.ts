/**
 * Property 15: Email Validation Rejection
 *
 * For any string that does not match the pattern `local-part@domain` where
 * domain contains at least one dot and a TLD of ≥2 characters, the newsletter
 * form shall reject the submission with an inline error and shall not make a
 * database request.
 *
 * **Validates: Requirements 17.6**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { isValidEmail } from '@/lib/validation';

// --- Arbitraries ---

/** Generate a valid local part (non-empty, alphanumeric + allowed specials) */
const validLocalPart = fc
  .string({ minLength: 1, maxLength: 30 })
  .map((s) => s.replace(/[^a-zA-Z0-9._%+\-]/g, 'a'))
  .filter((s) => s.length > 0);

/** Generate a valid domain label */
const domainLabel = fc
  .string({ minLength: 1, maxLength: 15 })
  .map((s) => s.replace(/[^a-zA-Z0-9\-]/g, 'a'))
  .map((s) => {
    // Ensure no leading/trailing hyphen
    let result = s.replace(/^-+/, 'a').replace(/-+$/, 'a');
    return result.length === 0 ? 'example' : result;
  });

/** Generate a valid TLD (≥2 alphabetic characters) */
const validTld = fc
  .string({ minLength: 2, maxLength: 6 })
  .map((s) => s.replace(/[^a-zA-Z]/g, 'c'))
  .filter((s) => s.length >= 2);

/** Generate a valid email address */
const validEmail = fc
  .tuple(validLocalPart, domainLabel, validTld)
  .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

/** Generate strings missing the @ symbol entirely */
const noAtSymbol = fc
  .string({ minLength: 1, maxLength: 50 })
  .map((s) => s.replace(/@/g, 'x'))
  .filter((s) => !s.includes('@'));

/** Generate strings with @ but no dot in domain */
const noDotInDomain = fc
  .tuple(
    validLocalPart,
    fc.string({ minLength: 1, maxLength: 15 }).map((s) => s.replace(/[^a-zA-Z0-9\-]/g, 'a')),
  )
  .map(([local, domain]) => `${local}@${domain}`)
  .filter((s) => {
    const afterAt = s.split('@')[1];
    return afterAt !== undefined && !afterAt.includes('.');
  });

/** Generate strings with @ and dot but TLD < 2 characters */
const shortTld = fc
  .tuple(validLocalPart, domainLabel, fc.constantFrom('a', 'b', 'c', 'x', 'z'))
  .map(([local, domain, tldChar]) => `${local}@${domain}.${tldChar}`);

/** Generate strings with empty local part (@domain.com) */
const emptyLocalPart = fc
  .tuple(domainLabel, validTld)
  .map(([domain, tld]) => `@${domain}.${tld}`);

/** Generate strings with multiple @ symbols */
const multipleAt = fc
  .tuple(validLocalPart, validLocalPart, domainLabel, validTld)
  .map(([local1, local2, domain, tld]) => `${local1}@${local2}@${domain}.${tld}`);

/** Generate empty or whitespace-only strings */
const emptyOrWhitespace = fc.constantFrom('', ' ', '  ', '\t', '\n', '   ');

// --- Property Tests ---

describe('Property 15: Email Validation Rejection', () => {
  it('should accept valid email addresses (local-part@domain with dot and ≥2 char TLD)', () => {
    fc.assert(
      fc.property(validEmail, (email) => {
        expect(isValidEmail(email)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject strings without an @ symbol', () => {
    fc.assert(
      fc.property(noAtSymbol, (input) => {
        expect(isValidEmail(input)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject strings with @ but no dot in domain', () => {
    fc.assert(
      fc.property(noDotInDomain, (input) => {
        expect(isValidEmail(input)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject strings with TLD shorter than 2 characters', () => {
    fc.assert(
      fc.property(shortTld, (input) => {
        expect(isValidEmail(input)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject strings with empty local part', () => {
    fc.assert(
      fc.property(emptyLocalPart, (input) => {
        expect(isValidEmail(input)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject strings with multiple @ symbols', () => {
    fc.assert(
      fc.property(multipleAt, (input) => {
        expect(isValidEmail(input)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject empty or whitespace-only strings', () => {
    fc.assert(
      fc.property(emptyOrWhitespace, (input) => {
        expect(isValidEmail(input)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject any string not matching local-part@domain.tld pattern', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          noAtSymbol,
          noDotInDomain,
          shortTld,
          emptyLocalPart,
          multipleAt,
          emptyOrWhitespace,
        ),
        (invalidInput) => {
          expect(isValidEmail(invalidInput)).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});
