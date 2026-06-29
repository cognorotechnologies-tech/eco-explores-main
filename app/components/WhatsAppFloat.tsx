'use client';

import { MessageCircle } from 'lucide-react';
import { trackEvent } from '@/lib/analytics/track-event';

type Props = {
  phone?: string;
};

export function WhatsAppFloat({ phone = '919317623773' }: Props) {
  const message = encodeURIComponent(
    'Hi EcoExplores! I am interested in learning about your Himalayan tours.'
  );

  function handleClick() {
    trackEvent('whatsapp_clicked');
  }

  return (
    <a
      href={`https://wa.me/${phone.replace(/\D/g, '')}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="whatsapp-float"
      onClick={handleClick}
    >
      <span className="whatsapp-float-ring" />
      <MessageCircle size={28} fill="white" strokeWidth={0} />
    </a>
  );
}
