'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

interface LazySectionProps {
  children: ReactNode;
  minHeight?: number;
  rootMargin?: string;
}

/**
 * Defers rendering of children until the placeholder enters the viewport.
 * Uses IntersectionObserver with configurable rootMargin for pre-loading.
 * Disconnects observer after first intersection.
 */
export function LazySection({
  children,
  minHeight = 400,
  rootMargin = '200px',
}: LazySectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Fallback for environments without IntersectionObserver
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  if (!visible) {
    return (
      <div
        ref={ref}
        style={{ minHeight }}
        className="animate-pulse bg-mist/50"
        aria-hidden="true"
      />
    );
  }

  return <div ref={ref}>{children}</div>;
}
