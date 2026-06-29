'use client';

import { useState, useCallback } from 'react';
import { Activity, Filter, Loader2, CheckCircle } from 'lucide-react';
import type { ActivityLogWithActor } from '@/lib/admin/dashboard-data';
import { formatRelativeTime, filterEventsByType } from '@/lib/admin/dashboard-metrics';

interface ActivityTimelineProps {
  initialEvents: ActivityLogWithActor[];
  totalCount: number;
}

type FilterType = 'all' | 'quotes' | 'content';

const FILTER_OPTIONS: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'quotes', label: 'Quotes' },
  { value: 'content', label: 'Content' },
];

const PAGE_SIZE = 20;

function getActionDescription(event: ActivityLogWithActor): string {
  const { action, entityType } = event;

  if (entityType.includes('quote')) {
    if (action === 'created' || action === 'submitted') return 'created a quote';
    if (action === 'status_changed') return 'updated quote status';
    return `${action} a quote`;
  }

  if (entityType.includes('blog')) {
    if (action === 'published') return 'published a blog post';
    if (action === 'created') return 'created a blog post';
    return `${action} a blog post`;
  }

  if (entityType.includes('package')) {
    if (action === 'created') return 'created a package';
    if (action === 'updated') return 'updated a package';
    return `${action} a package`;
  }

  return `${action} ${entityType}`;
}

function getEntityDetails(event: ActivityLogWithActor): string | null {
  const { metadata, entityType } = event;

  if (entityType.includes('quote') && metadata) {
    const parts: string[] = [];
    if (metadata.customer_name || metadata.fullName) {
      parts.push(String(metadata.customer_name || metadata.fullName));
    }
    if (metadata.destination) {
      parts.push(String(metadata.destination));
    }
    if (metadata.group_size || metadata.groupSize) {
      parts.push(`${metadata.group_size || metadata.groupSize} pax`);
    }
    return parts.length > 0 ? parts.join(' · ') : null;
  }

  return null;
}

function isNewQuoteEntry(event: ActivityLogWithActor): boolean {
  return (
    event.entityType.includes('quote') &&
    (event.action === 'created' || event.action === 'submitted') &&
    event.metadata?.status === 'new'
  );
}

function getBorderColor(entityType: string): string {
  if (entityType.includes('quote')) return 'border-l-teal';
  return 'border-l-gold';
}

export function ActivityTimeline({ initialEvents, totalCount }: ActivityTimelineProps) {
  const [events, setEvents] = useState<ActivityLogWithActor[]>(initialEvents);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [contactedIds, setContactedIds] = useState<Set<string>>(new Set());
  const [contactingIds, setContactingIds] = useState<Set<string>>(new Set());
  const [displayedTotal, setDisplayedTotal] = useState(totalCount);

  const now = new Date();

  const handleFilterChange = useCallback(async (filter: FilterType) => {
    setActiveFilter(filter);
    setIsLoading(true);

    try {
      const res = await fetch(
        `/api/admin/activity?type=${filter}&offset=0&limit=${PAGE_SIZE}`
      );

      if (!res.ok) throw new Error('Failed to fetch');

      const json = await res.json();
      setEvents(json.data);
      setDisplayedTotal(json.total);
    } catch {
      // On error, fall back to client-side filtering of initial events
      const filtered = filterEventsByType(initialEvents, filter);
      setEvents(filtered);
      setDisplayedTotal(filtered.length);
    } finally {
      setIsLoading(false);
    }
  }, [initialEvents]);

  const handleLoadMore = useCallback(async () => {
    setIsLoadingMore(true);

    try {
      const res = await fetch(
        `/api/admin/activity?type=${activeFilter}&offset=${events.length}&limit=${PAGE_SIZE}`
      );

      if (!res.ok) throw new Error('Failed to load more');

      const json = await res.json();
      setEvents((prev) => [...prev, ...json.data]);
      setDisplayedTotal(json.total);
    } catch {
      // Silently fail — user can retry
    } finally {
      setIsLoadingMore(false);
    }
  }, [activeFilter, events.length]);

  const handleMarkContacted = useCallback(async (event: ActivityLogWithActor) => {
    const quoteId = event.entityId;

    // Optimistic UI
    setContactingIds((prev) => new Set(prev).add(quoteId));
    setContactedIds((prev) => new Set(prev).add(quoteId));

    try {
      const res = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'contacted' }),
      });

      if (!res.ok) throw new Error('Failed to update');
    } catch {
      // Revert optimistic update on error
      setContactedIds((prev) => {
        const next = new Set(prev);
        next.delete(quoteId);
        return next;
      });
    } finally {
      setContactingIds((prev) => {
        const next = new Set(prev);
        next.delete(quoteId);
        return next;
      });
    }
  }, []);

  const hasMore = events.length < displayedTotal;

  return (
    <div className="card p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="rounded-full bg-teal/10 p-1.5">
            <Activity size={16} className="text-teal" />
          </div>
          <h3 className="font-display text-base text-forest font-semibold">
            Activity Timeline
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <Filter size={14} className="text-trail" />
          <span className="text-xs text-trail font-mono">{displayedTotal} events</span>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="flex gap-1 mb-4">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option.value}
            onClick={() => handleFilterChange(option.value)}
            disabled={isLoading}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
              activeFilter === option.value
                ? 'bg-teal text-white'
                : 'bg-cream text-trail hover:bg-teal/10 hover:text-teal'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 size={20} className="animate-spin text-teal" />
          <span className="ml-2 text-sm text-trail">Loading events...</span>
        </div>
      )}

      {/* Events List */}
      {!isLoading && (
        <div className="space-y-2">
          {events.length === 0 ? (
            <p className="text-sm text-trail py-4 text-center">No activity events found</p>
          ) : (
            events.map((event) => {
              const details = getEntityDetails(event);
              const isQuoteNew = isNewQuoteEntry(event);
              const isContacted = contactedIds.has(event.entityId);
              const isContacting = contactingIds.has(event.entityId);

              return (
                <div
                  key={event.id}
                  className={`border-l-3 ${getBorderColor(event.entityType)} rounded-card bg-cream/50 px-4 py-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      {/* Actor + Action */}
                      <p className="text-sm text-forest">
                        <span className="font-semibold">{event.actorName}</span>
                        {' '}
                        <span className="text-trail">
                          {getActionDescription(event)}
                        </span>
                      </p>

                      {/* Entity Details (for quotes) */}
                      {details && (
                        <p className="text-xs text-trail mt-0.5 capitalize">
                          {details}
                        </p>
                      )}
                    </div>

                    {/* Timestamp */}
                    <span className="text-xs font-mono text-trail whitespace-nowrap">
                      {formatRelativeTime(event.createdAt, now)}
                    </span>
                  </div>

                  {/* Mark as Contacted Button */}
                  {isQuoteNew && !isContacted && (
                    <button
                      onClick={() => handleMarkContacted(event)}
                      disabled={isContacting}
                      className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-teal/10 text-teal hover:bg-teal/20 transition-colors disabled:opacity-50"
                    >
                      {isContacting ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <CheckCircle size={12} />
                      )}
                      Mark as Contacted
                    </button>
                  )}

                  {/* Contacted Badge */}
                  {isQuoteNew && isContacted && (
                    <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
                      <CheckCircle size={12} />
                      Contacted
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Load More Button */}
      {!isLoading && hasMore && (
        <div className="mt-4 text-center">
          <button
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full bg-cream text-trail hover:bg-teal/10 hover:text-teal transition-colors disabled:opacity-50"
          >
            {isLoadingMore ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Loading...
              </>
            ) : (
              'Load More'
            )}
          </button>
        </div>
      )}
    </div>
  );
}
