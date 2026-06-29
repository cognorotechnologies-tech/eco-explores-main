/**
 * Property 2: trackEvent Dispatch Correctness
 * Validates: Requirements 3.6, 3.7
 *
 * For any event name string and optional props object, calling `trackEvent` shall:
 * - dispatch to `window.plausible()` if and only if Plausible is configured
 * - dispatch to `window.dataLayer.push()` if and only if GTM is configured
 * - never throw an error regardless of which services are configured or unconfigured
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import * as fc from "fast-check";
import { trackEvent } from "@/lib/analytics/track-event";

// Arbitrary for event names: non-empty strings (realistic event identifiers)
const eventNameArb = fc.string({ minLength: 1, maxLength: 100 });

// Arbitrary for optional props: record of string key-value pairs
const propsArb = fc.option(
  fc.dictionary(
    fc.string({ minLength: 1, maxLength: 50 }),
    fc.string({ maxLength: 200 })
  ),
  { nil: undefined }
);

// Helper to access window as a generic record (avoids TS2352 with es5 target)
const win = window as unknown as Record<string, unknown>;

describe("Property 2: trackEvent Dispatch Correctness", () => {
  beforeEach(() => {
    // Reset window state before each test
    delete win.plausible;
    delete win.dataLayer;
  });

  it("dispatches to both Plausible and GTM when both are configured", () => {
    fc.assert(
      fc.property(eventNameArb, propsArb, (eventName, props) => {
        // Setup: both services configured
        const plausibleMock = vi.fn();
        const dataLayer: Record<string, unknown>[] = [];
        win.plausible = plausibleMock;
        win.dataLayer = dataLayer;

        trackEvent(eventName, props);

        // Plausible receives the event
        expect(plausibleMock).toHaveBeenCalledOnce();
        expect(plausibleMock).toHaveBeenCalledWith(eventName, { props });

        // GTM dataLayer receives the event
        expect(dataLayer).toHaveLength(1);
        expect(dataLayer[0]).toEqual({ event: eventName, ...props });
      }),
      { numRuns: 100 }
    );
  });

  it("dispatches only to Plausible when only Plausible is configured", () => {
    fc.assert(
      fc.property(eventNameArb, propsArb, (eventName, props) => {
        // Setup: only Plausible configured, no dataLayer
        const plausibleMock = vi.fn();
        win.plausible = plausibleMock;
        delete win.dataLayer;

        trackEvent(eventName, props);

        // Plausible receives the event
        expect(plausibleMock).toHaveBeenCalledOnce();
        expect(plausibleMock).toHaveBeenCalledWith(eventName, { props });

        // GTM does not receive anything (dataLayer doesn't exist)
        expect(win.dataLayer).toBeUndefined();
      }),
      { numRuns: 100 }
    );
  });

  it("dispatches only to GTM when only GTM is configured", () => {
    fc.assert(
      fc.property(eventNameArb, propsArb, (eventName, props) => {
        // Setup: only GTM configured, no Plausible
        const dataLayer: Record<string, unknown>[] = [];
        delete win.plausible;
        win.dataLayer = dataLayer;

        trackEvent(eventName, props);

        // Plausible is not called (doesn't exist)
        expect(win.plausible).toBeUndefined();

        // GTM dataLayer receives the event
        expect(dataLayer).toHaveLength(1);
        expect(dataLayer[0]).toEqual({ event: eventName, ...props });
      }),
      { numRuns: 100 }
    );
  });

  it("does not throw when neither service is configured", () => {
    fc.assert(
      fc.property(eventNameArb, propsArb, (eventName, props) => {
        // Setup: neither service configured
        delete win.plausible;
        delete win.dataLayer;

        // Should not throw
        expect(() => trackEvent(eventName, props)).not.toThrow();
      }),
      { numRuns: 100 }
    );
  });

  it("never throws for any arbitrary event name and props regardless of configuration", () => {
    // Arbitrary for configuration state
    const configArb = fc.record({
      hasPlausible: fc.boolean(),
      hasDataLayer: fc.boolean(),
    });

    fc.assert(
      fc.property(
        eventNameArb,
        propsArb,
        configArb,
        (eventName, props, config) => {
          // Setup based on arbitrary configuration
          if (config.hasPlausible) {
            win.plausible = vi.fn();
          } else {
            delete win.plausible;
          }

          if (config.hasDataLayer) {
            win.dataLayer = [];
          } else {
            delete win.dataLayer;
          }

          // Must never throw
          expect(() => trackEvent(eventName, props)).not.toThrow();
        }
      ),
      { numRuns: 100 }
    );
  });
});
