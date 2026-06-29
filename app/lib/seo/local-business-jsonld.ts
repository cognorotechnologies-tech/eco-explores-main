/**
 * Generates LocalBusiness (TravelAgency) JSON-LD structured data
 * from site_settings key-value pairs.
 *
 * Omits any property whose source value is empty or missing.
 */
export function generateLocalBusinessJsonLd(
  settings: Record<string, string>
): object {
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    name: 'EcoExplores',
  };

  // Address (PostalAddress)
  const address = settings.contact_address;
  if (address && address.trim().length > 0) {
    jsonLd.address = {
      '@type': 'PostalAddress',
      streetAddress: address.trim(),
    };
  }

  // Telephone
  const phone = settings.contact_phone;
  if (phone && phone.trim().length > 0) {
    jsonLd.telephone = phone.trim();
  }

  // Email
  const email = settings.contact_email;
  if (email && email.trim().length > 0) {
    jsonLd.email = email.trim();
  }

  // Geo coordinates
  const latitude = settings.business_latitude;
  const longitude = settings.business_longitude;
  if (
    latitude && latitude.trim().length > 0 &&
    longitude && longitude.trim().length > 0
  ) {
    jsonLd.geo = {
      '@type': 'GeoCoordinates',
      latitude: latitude.trim(),
      longitude: longitude.trim(),
    };
  }

  // Opening hours specification
  const hoursJson = settings.business_hours_json;
  if (hoursJson && hoursJson.trim().length > 0) {
    try {
      const hours: Array<{ days: string[]; opens: string; closes: string }> =
        JSON.parse(hoursJson);

      if (Array.isArray(hours) && hours.length > 0) {
        jsonLd.openingHoursSpecification = hours.map((entry) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: entry.days,
          opens: entry.opens,
          closes: entry.closes,
        }));
      }
    } catch {
      // Invalid JSON — omit openingHoursSpecification
    }
  }

  return jsonLd;
}
