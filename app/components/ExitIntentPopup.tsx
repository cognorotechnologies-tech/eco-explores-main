'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { trackEvent } from '@/lib/analytics/track-event';

export interface ExitIntentPopupProps {
  tourName: string;
  whatsappNumber: string; // from site_settings.contact_whatsapp
}

const SESSION_KEY = 'exit_popup_dismissed';
const DELAY_MS = 10_000;
const MIN_WIDTH = 768;

export function ExitIntentPopup({ tourName, whatsappNumber }: ExitIntentPopupProps) {
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const headingId = 'exit-popup-heading';

  // Activation: wait 10s, check sessionStorage, check viewport width
  useEffect(() => {
    // Don't activate if whatsapp number is not configured
    if (!whatsappNumber) return;

    // Check viewport width — desktop only
    if (typeof window === 'undefined' || window.innerWidth < MIN_WIDTH) {
      return;
    }

    // Check if already dismissed this session
    try {
      if (sessionStorage.getItem(SESSION_KEY)) {
        return;
      }
    } catch {
      // sessionStorage unavailable — proceed anyway
    }

    const timer = setTimeout(() => {
      setActive(true);
    }, DELAY_MS);

    return () => clearTimeout(timer);
  }, [whatsappNumber]);

  // Mouse leave listener (exit intent detection)
  useEffect(() => {
    if (!active) return;

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY < 0) {
        previousFocusRef.current = document.activeElement as HTMLElement | null;
        setVisible(true);
        trackEvent('exit_popup_shown');
      }
    };

    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [active]);

  const dismiss = useCallback(() => {
    setVisible(false);
    setActive(false);

    // Store dismissal in sessionStorage
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // sessionStorage unavailable — ignore
    }

    // Return focus to previously focused element
    if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
      previousFocusRef.current.focus();
    }
  }, []);

  // Focus trap and keyboard handling
  useEffect(() => {
    if (!visible) return;

    // Focus the modal on open
    const modal = modalRef.current;
    if (modal) {
      modal.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss();
        return;
      }

      if (e.key === 'Tab' && modal) {
        const focusableElements = modal.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        const focusable = Array.from(focusableElements);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [visible, dismiss]);

  // Don't render if whatsapp number is not configured or popup not visible
  if (!whatsappNumber || !visible) return null;

  const whatsappMessage = encodeURIComponent(
    `Hi EcoExplores! I'm interested in the ${tourName} tour. Can you share more details?`
  );
  const whatsappLink = `https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${whatsappMessage}`;

  return (
    <div
      className="fixed inset-0 z-50 hidden items-center justify-center md:flex"
      style={{ background: 'rgba(26,36,32,0.7)' }}
      onClick={dismiss}
      aria-hidden="true"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="relative mx-4 w-full max-w-md rounded-modal bg-white p-8 shadow-modal outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-trail transition-colors hover:bg-mist hover:text-forest"
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>

        {/* Content */}
        <h2
          id={headingId}
          className="pr-8 font-display text-display-sm text-forest"
        >
          Wait — interested in {tourName}?
        </h2>

        <p className="mt-4 text-body-md leading-7 text-trail">
          Get instant answers about this tour on WhatsApp. Our team is ready to help you plan your perfect Himalayan adventure.
        </p>

        {/* WhatsApp CTA */}
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary mt-6 w-full"
        >
          <MessageCircle size={18} fill="currentColor" strokeWidth={0} />
          Chat on WhatsApp
        </a>

        <button
          type="button"
          onClick={dismiss}
          className="mt-3 w-full text-center text-body-sm text-trail transition-colors hover:text-forest"
        >
          No thanks, I&apos;ll keep browsing
        </button>
      </div>
    </div>
  );
}
