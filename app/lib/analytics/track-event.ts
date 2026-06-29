/**
 * Analytics event tracking utility.
 *
 * Dispatches named events to Plausible and/or GTM (via dataLayer),
 * depending on which services are configured at runtime.
 * Never throws — silently skips if a service is unavailable.
 */

declare global {
  interface Window {
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, string> }
    ) => void;
    dataLayer?: Record<string, unknown>[];
  }
}

/**
 * Fire a named analytics event to all configured services.
 *
 * - Dispatches to Plausible via `window.plausible(eventName, { props })` if available.
 * - Dispatches to GTM via `window.dataLayer.push({ event, ...props })` if available.
 * - Never throws regardless of configuration state.
 *
 * @param eventName - The event name (e.g. "quote_submitted", "whatsapp_clicked")
 * @param props - Optional key-value properties attached to the event
 */
export function trackEvent(
  eventName: string,
  props?: Record<string, string>
): void {
  try {
    if (typeof window === "undefined") {
      return;
    }

    // Dispatch to Plausible if configured
    if (typeof window.plausible === "function") {
      window.plausible(eventName, { props });
    }

    // Dispatch to GTM dataLayer if configured
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...props });
    }
  } catch {
    // Never throw — analytics failures must not affect user experience
  }
}
