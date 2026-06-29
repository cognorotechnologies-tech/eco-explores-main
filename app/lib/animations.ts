import type { Variants } from 'framer-motion';

/* ── Fade-up (standard section entry) ── */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

/* ── Stagger container ── */
export const staggerContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

/* ── Hero content stages ── */
export const heroStagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.2, delayChildren: 0.3 } },
};

export const heroChild: Variants = {
  hidden: { opacity: 0, y: 60 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: 'easeOut' } },
};

/* ── Card hover (spring) ── */
export const cardHover: Variants = {
  rest: { y: 0, boxShadow: '0 4px 24px rgba(44,62,53,0.08)' },
  hover: {
    y: -6,
    boxShadow: '0 16px 48px rgba(44,62,53,0.16)',
    transition: { type: 'spring', stiffness: 300, damping: 20 },
  },
};

/* ── Fade-in (generic) ── */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.5, ease: 'easeOut' } },
};

/* ── Scale on hover (for images) ── */
export const imageZoom: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.06, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] } },
};

/* ── Slide-in from right (mobile menu, modals) ── */
export const slideRight: Variants = {
  hidden: { x: '100%' },
  visible: { x: 0, transition: { duration: 0.3, ease: 'easeOut' } },
  exit: { x: '100%', transition: { duration: 0.25, ease: 'easeIn' } },
};

/* ── Mega menu dropdown ── */
export const megaMenu: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

/* ── Counter animation helper ── */
export function useCounterTarget(end: number, duration = 1.5) {
  return {
    initial: 0,
    target: end,
    duration,
  };
}

/* ── Viewport trigger defaults ── */
export const viewportOnce = { once: true, margin: '-80px' as const };
