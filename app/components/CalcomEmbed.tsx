'use client';

import { useState, useEffect } from 'react';
import Cal from '@calcom/embed-react';
import { ConsultationForm } from './ConsultationForm';
import { trackEvent } from '@/lib/analytics/track-event';

interface CalcomEmbedProps {
  calLink: string;
}

export function CalcomEmbed({ calLink }: CalcomEmbedProps) {
  const [timedOut, setTimedOut] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!loaded) {
        setTimedOut(true);
      }
    }, 10_000);

    return () => clearTimeout(timer);
  }, [loaded]);

  // Listen for Cal.com embed ready event
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // Cal.com embed sends postMessage events when ready
      if (
        event.data &&
        typeof event.data === 'object' &&
        ('type' in event.data) &&
        (event.data.type === 'CAL:namespace:__routeChanged' ||
         event.data.type === 'CAL:namespace:linkReady' ||
         event.data.type === '__routeChanged' ||
         event.data.type === 'linkReady')
      ) {
        setLoaded(true);
      }

      // Cal.com booking confirmed event
      if (
        event.data &&
        typeof event.data === 'object' &&
        ('type' in event.data) &&
        (event.data.type === 'CAL:namespace:bookingSuccessful' ||
         event.data.type === 'bookingSuccessful')
      ) {
        trackEvent('consultation_booked');
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  if (timedOut || error) {
    return (
      <div>
        <div className="mb-4 rounded-lg border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-forest">
          The scheduling widget is temporarily unavailable. Please use the form below to request a consultation.
        </div>
        <ConsultationForm />
      </div>
    );
  }

  return (
    <div className="relative min-h-[500px]">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-forest/20 border-t-forest" />
        </div>
      )}
      <Cal
        calLink={calLink}
        style={{ width: '100%', height: '100%', overflow: 'scroll', minHeight: '500px' }}
        config={{
          theme: 'light',
          branding: { brandColor: '#2C3E35' },
        }}
      />
    </div>
  );
}
