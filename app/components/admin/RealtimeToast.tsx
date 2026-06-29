'use client';

import { useEffect, useState, useCallback } from 'react';
import { X, Bell } from 'lucide-react';
import { destinationLabels } from '@/lib/data-labels';
import type { QuoteRequest } from '@/lib/types';

interface ToastItem {
  id: string;
  quote: QuoteRequest;
  visible: boolean;
}

interface RealtimeToastProps {
  /** New quotes to display as toasts */
  newQuotes: QuoteRequest[];
  /** Called when all toasts have been dismissed/expired */
  onDismissAll?: () => void;
}

const TOAST_DURATION = 8000; // 8 seconds auto-dismiss

export function RealtimeToast({ newQuotes, onDismissAll }: RealtimeToastProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [processedIds, setProcessedIds] = useState<Set<string>>(new Set());

  // Add new quotes as toasts
  useEffect(() => {
    const newItems = newQuotes.filter((q) => !processedIds.has(q.id));
    if (newItems.length === 0) return;

    setProcessedIds((prev) => {
      const next = new Set(prev);
      newItems.forEach((q) => next.add(q.id));
      return next;
    });

    setToasts((prev) => [
      ...newItems.map((quote) => ({ id: quote.id, quote, visible: true })),
      ...prev,
    ]);
  }, [newQuotes, processedIds]);

  // Auto-dismiss toasts after 8 seconds
  useEffect(() => {
    const visibleToasts = toasts.filter((t) => t.visible);
    if (visibleToasts.length === 0) return;

    const timers = visibleToasts.map((toast) =>
      setTimeout(() => {
        dismissToast(toast.id);
      }, TOAST_DURATION)
    );

    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toasts.length]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, visible: false } : t));
      // Clean up invisible toasts
      const visible = next.filter((t) => t.visible);
      if (visible.length === 0) {
        onDismissAll?.();
        return [];
      }
      return next.filter((t) => t.visible);
    });
  }, [onDismissAll]);

  const visibleToasts = toasts.filter((t) => t.visible);

  if (visibleToasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-3"
      role="region"
      aria-label="New quote notifications"
      aria-live="polite"
    >
      {visibleToasts.slice(0, 5).map((toast) => (
        <div
          key={toast.id}
          className="animate-in slide-in-from-right flex w-80 items-start gap-3 rounded-lg border border-forest/10 bg-white p-4 shadow-lg"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold/20">
            <Bell size={16} className="text-forest" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-forest truncate">
              {toast.quote.fullName}
            </p>
            <p className="text-xs text-trail mt-0.5">
              New quote for {destinationLabels[toast.quote.destination] ?? toast.quote.destination}
            </p>
          </div>
          <button
            onClick={() => dismissToast(toast.id)}
            className="shrink-0 rounded p-1 text-trail hover:bg-cream hover:text-forest transition-colors"
            aria-label={`Dismiss notification for ${toast.quote.fullName}`}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
