import { describe, it, expect, beforeEach } from "vitest";
import * as fc from "fast-check";
import { captureUTMParams, getStoredUTM } from "@/lib/utm";

// Feature: seo-analytics-growth, Property 3: UTM Parameter Parsing and Filtering
// Feature: seo-analytics-growth, Property 4: UTM Parameter Merge Semantics

const STORAGE_KEY = "eco_utm_params";

const RECOGNIZED_UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

const MAX_VALUE_LENGTH = 256;

// --- Arbitraries ---

/** Generates a non-empty string value for a UTM parameter */
const utmValueArb = fc.string({ minLength: 1, maxLength: 512 });

/** Generates a recognized UTM key */
const recognizedKeyArb = fc.constantFrom(...RECOGNIZED_UTM_KEYS);

/** Generates an unrecognized utm_-prefixed key (not one of the 5 recognized) */
const unrecognizedUtmKeyArb = fc
  .string({ minLength: 1, maxLength: 30 })
  .filter(
    (s) =>
      !RECOGNIZED_UTM_KEYS.includes(s as (typeof RECOGNIZED_UTM_KEYS)[number])
  )
  .map((suffix) => `utm_${suffix}`);

/** Generates a set of recognized UTM params (1-5 keys with values) */
const recognizedParamsArb = fc
  .uniqueArray(recognizedKeyArb, { minLength: 1, maxLength: 5 })
  .chain((keys) =>
    fc.tuple(...keys.map(() => utmValueArb)).map((values) => {
      const params: Record<string, string> = {};
      keys.forEach((key, i) => {
        params[key] = values[i];
      });
      return params;
    })
  );

/** Generates a set of unrecognized utm_ params */
const unrecognizedParamsArb = fc
  .array(fc.tuple(unrecognizedUtmKeyArb, utmValueArb), {
    minLength: 1,
    maxLength: 5,
  })
  .map((pairs) => {
    const params: Record<string, string> = {};
    for (const [key, value] of pairs) {
      params[key] = value;
    }
    return params;
  });

/** Builds a URLSearchParams from a record */
function buildSearchParams(
  params: Record<string, string>
): URLSearchParams {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    sp.set(key, value);
  }
  return sp;
}

// --- Setup ---

beforeEach(() => {
  sessionStorage.clear();
});

// --- Property 3: UTM Parameter Parsing and Filtering ---
// *For any* URL search params string containing query parameters with the `utm_` prefix,
// `captureUTMParams` shall persist only the five recognized keys (utm_source, utm_medium,
// utm_campaign, utm_term, utm_content), ignore all other `utm_`-prefixed keys, and truncate
// each persisted value to a maximum of 256 characters.
// **Validates: Requirements 4.1, 4.6**

describe("Property 3: UTM Parameter Parsing and Filtering", () => {
  it("persists only recognized UTM keys and ignores unrecognized utm_-prefixed keys", () => {
    fc.assert(
      fc.property(
        recognizedParamsArb,
        unrecognizedParamsArb,
        (recognized, unrecognized) => {
          sessionStorage.clear();

          // Combine recognized and unrecognized params
          const allParams = { ...recognized, ...unrecognized };
          const searchParams = buildSearchParams(allParams);

          captureUTMParams(searchParams);

          // Read what was stored
          const raw = sessionStorage.getItem(STORAGE_KEY);
          expect(raw).not.toBeNull();
          const stored = JSON.parse(raw!) as Record<string, string>;

          // Only recognized keys should be stored
          for (const key of Object.keys(stored)) {
            expect(
              RECOGNIZED_UTM_KEYS.includes(
                key as (typeof RECOGNIZED_UTM_KEYS)[number]
              )
            ).toBe(true);
          }

          // All recognized keys from input should be present
          for (const key of Object.keys(recognized)) {
            expect(stored).toHaveProperty(key);
          }

          // No unrecognized keys should be stored
          for (const key of Object.keys(unrecognized)) {
            expect(stored).not.toHaveProperty(key);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("truncates each persisted value to a maximum of 256 characters", () => {
    fc.assert(
      fc.property(recognizedParamsArb, (recognized) => {
        sessionStorage.clear();

        const searchParams = buildSearchParams(recognized);
        captureUTMParams(searchParams);

        const raw = sessionStorage.getItem(STORAGE_KEY);
        expect(raw).not.toBeNull();
        const stored = JSON.parse(raw!) as Record<string, string>;

        // Every stored value must be at most 256 characters
        for (const value of Object.values(stored)) {
          expect(value.length).toBeLessThanOrEqual(MAX_VALUE_LENGTH);
        }

        // If original value was longer than 256, stored value should be exactly 256
        for (const [key, originalValue] of Object.entries(recognized)) {
          if (originalValue.length > MAX_VALUE_LENGTH) {
            expect(stored[key].length).toBe(MAX_VALUE_LENGTH);
            expect(stored[key]).toBe(
              originalValue.slice(0, MAX_VALUE_LENGTH)
            );
          } else {
            expect(stored[key]).toBe(originalValue);
          }
        }
      }),
      { numRuns: 100 }
    );
  });

  it("does not persist anything when only unrecognized utm_ keys are present", () => {
    fc.assert(
      fc.property(unrecognizedParamsArb, (unrecognized) => {
        sessionStorage.clear();

        const searchParams = buildSearchParams(unrecognized);
        captureUTMParams(searchParams);

        // Nothing should be stored
        const raw = sessionStorage.getItem(STORAGE_KEY);
        expect(raw).toBeNull();
      }),
      { numRuns: 100 }
    );
  });
});

// --- Property 4: UTM Parameter Merge Semantics ---
// *For any* two sets of UTM parameters A (already stored) and B (newly arrived),
// applying B shall overwrite only the keys present in B while retaining all keys
// from A that are not present in B.
// **Validates: Requirements 4.2**

describe("Property 4: UTM Parameter Merge Semantics", () => {
  it("overwrites only keys present in B while retaining keys from A not in B", () => {
    fc.assert(
      fc.property(
        recognizedParamsArb,
        recognizedParamsArb,
        (paramsA, paramsB) => {
          sessionStorage.clear();

          // Store set A first
          const searchParamsA = buildSearchParams(paramsA);
          captureUTMParams(searchParamsA);

          // Now apply set B
          const searchParamsB = buildSearchParams(paramsB);
          captureUTMParams(searchParamsB);

          // Read the merged result
          const raw = sessionStorage.getItem(STORAGE_KEY);
          expect(raw).not.toBeNull();
          const stored = JSON.parse(raw!) as Record<string, string>;

          // Keys in B should have B's values (truncated)
          for (const [key, value] of Object.entries(paramsB)) {
            const expected = value.slice(0, MAX_VALUE_LENGTH);
            expect(stored[key]).toBe(expected);
          }

          // Keys in A that are NOT in B should retain A's values (truncated)
          for (const [key, value] of Object.entries(paramsA)) {
            if (!(key in paramsB)) {
              const expected = value.slice(0, MAX_VALUE_LENGTH);
              expect(stored[key]).toBe(expected);
            }
          }

          // The merged result should contain the union of keys from A and B
          const expectedKeys = Array.from(new Set([
            ...Object.keys(paramsA),
            ...Object.keys(paramsB),
          ]));
          for (const key of expectedKeys) {
            expect(stored).toHaveProperty(key);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("applying an empty set B does not modify stored set A", () => {
    fc.assert(
      fc.property(recognizedParamsArb, (paramsA) => {
        sessionStorage.clear();

        // Store set A
        const searchParamsA = buildSearchParams(paramsA);
        captureUTMParams(searchParamsA);

        const rawAfterA = sessionStorage.getItem(STORAGE_KEY);

        // Apply empty params (no recognized keys)
        const emptyParams = new URLSearchParams();
        captureUTMParams(emptyParams);

        // Storage should remain unchanged
        const rawAfterEmpty = sessionStorage.getItem(STORAGE_KEY);
        expect(rawAfterEmpty).toBe(rawAfterA);
      }),
      { numRuns: 100 }
    );
  });
});
