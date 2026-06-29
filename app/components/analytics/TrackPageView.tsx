'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/analytics/track-event';

interface TrackPageViewProps {
  slug: string;
}

/**
 * Fires a `package_viewed` event with the tour slug on mount.
 * Used on tour detail pages to track page views as conversion events.
 */
export function TrackPageView({ slug }: TrackPageViewProps) {
  useEffect(() => {
    trackEvent('package_viewed', { slug });
  }, [slug]);

  return null;
}
