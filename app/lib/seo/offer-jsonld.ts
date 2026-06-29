/**
 * Generates Schema.org Offer structured data for urgency banners.
 *
 * Returns null if the offer should not be displayed (disabled, missing headline,
 * or deadline in the past). Otherwise returns a valid Offer JSON-LD object.
 */
export function generateOfferJsonLd(
  settings: Record<string, string>,
  serverTime: Date
): object | null {
  // Must be explicitly enabled
  if (settings.urgency_enabled !== 'true') {
    return null;
  }

  // Headline must be non-empty
  const headline = settings.urgency_headline;
  if (!headline || headline.trim().length === 0) {
    return null;
  }

  // Deadline must be a valid future date
  const deadlineStr = settings.urgency_deadline;
  if (!deadlineStr || deadlineStr.trim().length === 0) {
    return null;
  }

  const deadline = new Date(deadlineStr);
  if (isNaN(deadline.getTime())) {
    return null;
  }

  if (deadline.getTime() <= serverTime.getTime()) {
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Offer',
    name: headline,
    validThrough: deadline.toISOString(),
    availability: 'https://schema.org/LimitedAvailability',
    seller: {
      '@type': 'Organization',
      name: 'EcoExplores',
    },
  };
}
