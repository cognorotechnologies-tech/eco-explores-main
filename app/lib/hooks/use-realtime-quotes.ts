'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/browser';
import { quoteFromRow } from '@/lib/supabase-mappers';
import type { QuoteRequest } from '@/lib/types';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface RealtimeQuoteEvent {
  type: 'INSERT' | 'UPDATE';
  quote: QuoteRequest;
}

export type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

export interface UseRealtimeQuotesReturn {
  newQuotes: QuoteRequest[];
  updatedQuotes: QuoteRequest[];
  events: RealtimeQuoteEvent[];
  clearNewQuotes: () => void;
  isConnected: boolean;
  connectionStatus: ConnectionStatus;
  reconnect: () => void;
}

/**
 * Hook that subscribes to Supabase Realtime changes on the `quote_requests` table.
 * Simplified reconnection: relies on Supabase's built-in reconnect, with a manual
 * reconnect button as fallback.
 */
export function useRealtimeQuotes(): UseRealtimeQuotesReturn {
  const [newQuotes, setNewQuotes] = useState<QuoteRequest[]>([]);
  const [updatedQuotes, setUpdatedQuotes] = useState<QuoteRequest[]>([]);
  const [events, setEvents] = useState<RealtimeQuoteEvent[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('reconnecting');
  const channelRef = useRef<RealtimeChannel | null>(null);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  const mountedRef = useRef(true);

  const setupChannel = useCallback(() => {
    if (!supabaseRef.current) {
      supabaseRef.current = createClient();
    }
    const supabase = supabaseRef.current;

    // Clean up any existing channel
    if (channelRef.current) {
      try {
        supabase.removeChannel(channelRef.current);
      } catch {
        // Ignore cleanup errors
      }
      channelRef.current = null;
    }

    const channel = supabase
      .channel(`quotes-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'quote_requests' },
        (payload) => {
          if (!mountedRef.current) return;
          const quote = quoteFromRow(payload.new);
          setNewQuotes((prev) => [quote, ...prev]);
          setEvents((prev) => [{ type: 'INSERT', quote }, ...prev]);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'quote_requests' },
        (payload) => {
          if (!mountedRef.current) return;
          const quote = quoteFromRow(payload.new);
          setUpdatedQuotes((prev) => {
            const idx = prev.findIndex((q) => q.id === quote.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = quote;
              return next;
            }
            return [quote, ...prev];
          });
          setEvents((prev) => [{ type: 'UPDATE', quote }, ...prev]);
        }
      )
      .subscribe((status) => {
        if (!mountedRef.current) return;
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnectionStatus('disconnected');
        } else if (status === 'CLOSED') {
          setConnectionStatus('disconnected');
        }
      });

    channelRef.current = channel;
  }, []);

  const reconnect = useCallback(() => {
    setConnectionStatus('reconnecting');
    setupChannel();
  }, [setupChannel]);

  useEffect(() => {
    mountedRef.current = true;
    setupChannel();

    return () => {
      mountedRef.current = false;
      if (channelRef.current && supabaseRef.current) {
        try {
          supabaseRef.current.removeChannel(channelRef.current);
        } catch {
          // Ignore cleanup errors
        }
        channelRef.current = null;
      }
    };
  }, [setupChannel]);

  const clearNewQuotes = useCallback(() => {
    setNewQuotes([]);
  }, []);

  return {
    newQuotes,
    updatedQuotes,
    events,
    clearNewQuotes,
    isConnected: connectionStatus === 'connected',
    connectionStatus,
    reconnect,
  };
}
