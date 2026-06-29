'use client';

import { Bell, WifiOff, RefreshCw } from 'lucide-react';
import { useRealtimeQuotes } from '@/lib/hooks/use-realtime-quotes';
import { RealtimeToast } from '@/components/admin/RealtimeToast';

/**
 * A notification indicator for the admin dashboard that shows
 * when new quotes arrive in real-time. Includes toast notifications
 * and connection status indicators.
 */
export function RealtimeNotificationBadge() {
  const { newQuotes, clearNewQuotes, connectionStatus, reconnect } = useRealtimeQuotes();

  return (
    <>
      <RealtimeToast newQuotes={newQuotes} onDismissAll={clearNewQuotes} />
      {newQuotes.length > 0 && (
        <div className="fixed top-4 right-4 z-40">
          <div className="flex items-center gap-2 rounded-full bg-gold/90 px-3 py-1.5 text-sm font-medium text-forest shadow-md">
            <Bell size={14} className="animate-bounce" />
            <span>{newQuotes.length} new {newQuotes.length === 1 ? 'quote' : 'quotes'}</span>
          </div>
        </div>
      )}

      {/* Connected indicator */}
      {connectionStatus === 'connected' && (
        <div className="fixed bottom-4 left-4 z-40">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 border border-green-200 px-2.5 py-1 text-xs text-green-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            Live updates active
          </span>
        </div>
      )}

      {/* Reconnecting indicator */}
      {connectionStatus === 'reconnecting' && (
        <div className="fixed bottom-4 left-4 z-40">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-50 border border-yellow-300 px-2.5 py-1 text-xs text-yellow-800 shadow-sm">
            <RefreshCw size={12} className="animate-spin" />
            Reconnecting...
          </span>
        </div>
      )}

      {/* Disconnected error indicator */}
      {connectionStatus === 'disconnected' && (
        <div className="fixed bottom-4 left-4 z-40">
          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 border border-red-300 px-3 py-1.5 text-xs text-red-700 shadow-sm">
            <WifiOff size={12} />
            <span>Live updates unavailable</span>
            <button
              onClick={reconnect}
              className="ml-1 rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800 hover:bg-red-200 transition-colors focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-1"
            >
              Refresh
            </button>
          </span>
        </div>
      )}
    </>
  );
}
