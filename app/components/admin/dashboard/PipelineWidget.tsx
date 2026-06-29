'use client';

import { useState, useCallback } from 'react';
import { ChevronRight } from 'lucide-react';
import type { PipelineGroup } from '@/lib/admin/dashboard-metrics';
import type { QuoteWithPackage } from '@/lib/admin/dashboard-data';
import { isPriorityQuote, getNextStatus } from '@/lib/admin/dashboard-metrics';
import { useToast } from '@/components/admin/Toast';
import type { QuoteStatus } from '@/lib/types';

interface PipelineWidgetProps {
  groups: PipelineGroup[];
  quotes: QuoteWithPackage[];
  showRevenue: boolean; // false for employees
}

const STATUS_LABELS: Record<QuoteStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  quoted: 'Quoted',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
};

const STATUS_COLORS: Record<QuoteStatus, string> = {
  new: 'bg-gold/10 border-gold/30',
  contacted: 'bg-teal/10 border-teal/30',
  quoted: 'bg-forest/10 border-forest/30',
  confirmed: 'bg-green-50 border-green-200',
  cancelled: 'bg-gray-50 border-gray-200',
};

const STATUS_HEADER_COLORS: Record<QuoteStatus, string> = {
  new: 'text-gold',
  contacted: 'text-teal',
  quoted: 'text-forest',
  confirmed: 'text-green-700',
  cancelled: 'text-gray-500',
};

function formatRevenue(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function PipelineWidget({ groups, quotes, showRevenue }: PipelineWidgetProps) {
  const toast = useToast();
  const [localQuotes, setLocalQuotes] = useState<QuoteWithPackage[]>(quotes);
  const [advancingIds, setAdvancingIds] = useState<Set<string>>(new Set());

  // Group quotes by status, ordered by createdAt descending
  const quotesByStatus = useCallback(
    (status: QuoteStatus): QuoteWithPackage[] => {
      return localQuotes
        .filter((q) => q.status === status)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },
    [localQuotes]
  );

  // Compute local groups from localQuotes for optimistic UI
  const localGroups = useCallback((): PipelineGroup[] => {
    return groups.map((g) => {
      const statusQuotes = localQuotes.filter((q) => q.status === g.status);
      return {
        status: g.status,
        count: statusQuotes.length,
        estimatedRevenue: g.estimatedRevenue, // keep original revenue calc
      };
    });
  }, [groups, localQuotes]);

  const handleAdvance = async (quoteId: string, currentStatus: QuoteStatus) => {
    const nextStatus = getNextStatus(currentStatus);
    if (!nextStatus) return;

    // Optimistic update
    setAdvancingIds((prev) => new Set(prev).add(quoteId));
    setLocalQuotes((prev) =>
      prev.map((q) => (q.id === quoteId ? { ...q, status: nextStatus } : q))
    );

    try {
      const res = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        throw new Error('Failed to update status');
      }
    } catch {
      // Revert optimistic update
      setLocalQuotes((prev) =>
        prev.map((q) => (q.id === quoteId ? { ...q, status: currentStatus } : q))
      );
      toast.error('Failed to advance quote status. Please try again.');
    } finally {
      setAdvancingIds((prev) => {
        const next = new Set(prev);
        next.delete(quoteId);
        return next;
      });
    }
  };

  const computedGroups = localGroups();

  return (
    <div className="card p-6">
      <h2 className="font-display text-lg text-forest mb-4">Sales Pipeline</h2>

      {/* Desktop: Horizontal columns (≥768px) */}
      <div className="hidden md:grid md:grid-cols-5 gap-3">
        {computedGroups.map((group) => (
          <PipelineColumn
            key={group.status}
            group={group}
            quotes={quotesByStatus(group.status)}
            showRevenue={showRevenue}
            advancingIds={advancingIds}
            onAdvance={handleAdvance}
          />
        ))}
      </div>

      {/* Mobile: Compact list view (<768px) */}
      <div className="md:hidden space-y-4">
        {computedGroups.map((group) => (
          <PipelineSection
            key={group.status}
            group={group}
            quotes={quotesByStatus(group.status)}
            showRevenue={showRevenue}
            advancingIds={advancingIds}
            onAdvance={handleAdvance}
          />
        ))}
      </div>
    </div>
  );
}

// --- Desktop Column ---

interface PipelineColumnProps {
  group: PipelineGroup;
  quotes: QuoteWithPackage[];
  showRevenue: boolean;
  advancingIds: Set<string>;
  onAdvance: (quoteId: string, currentStatus: QuoteStatus) => void;
}

function PipelineColumn({ group, quotes, showRevenue, advancingIds, onAdvance }: PipelineColumnProps) {
  const nextStatus = getNextStatus(group.status);

  return (
    <div className={`rounded-card border p-3 ${STATUS_COLORS[group.status]}`}>
      {/* Column header */}
      <div className="mb-3">
        <div className={`font-mono text-[10px] uppercase tracking-[0.14em] ${STATUS_HEADER_COLORS[group.status]}`}>
          {STATUS_LABELS[group.status]}
        </div>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-display text-2xl text-forest">{group.count}</span>
          {showRevenue && (
            <span className="font-mono text-[10px] text-trail">
              {formatRevenue(group.estimatedRevenue)}
            </span>
          )}
        </div>
      </div>

      {/* Quote cards */}
      <div className="space-y-2 max-h-[400px] overflow-y-auto">
        {quotes.map((quote) => (
          <PipelineCard
            key={quote.id}
            quote={quote}
            showAdvance={!!nextStatus}
            isAdvancing={advancingIds.has(quote.id)}
            onAdvance={() => onAdvance(quote.id, quote.status)}
          />
        ))}
        {quotes.length === 0 && (
          <p className="text-[11px] text-trail italic py-2">No quotes</p>
        )}
      </div>
    </div>
  );
}

// --- Mobile Section ---

interface PipelineSectionProps {
  group: PipelineGroup;
  quotes: QuoteWithPackage[];
  showRevenue: boolean;
  advancingIds: Set<string>;
  onAdvance: (quoteId: string, currentStatus: QuoteStatus) => void;
}

function PipelineSection({ group, quotes, showRevenue, advancingIds, onAdvance }: PipelineSectionProps) {
  const nextStatus = getNextStatus(group.status);

  return (
    <div className={`rounded-card border p-3 ${STATUS_COLORS[group.status]}`}>
      {/* Section header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`font-mono text-[10px] uppercase tracking-[0.14em] ${STATUS_HEADER_COLORS[group.status]}`}>
            {STATUS_LABELS[group.status]}
          </span>
          <span className="font-display text-lg text-forest">{group.count}</span>
        </div>
        {showRevenue && (
          <span className="font-mono text-[10px] text-trail">
            {formatRevenue(group.estimatedRevenue)}
          </span>
        )}
      </div>

      {/* Compact quote rows */}
      <div className="space-y-1.5">
        {quotes.map((quote) => (
          <CompactQuoteRow
            key={quote.id}
            quote={quote}
            showAdvance={!!nextStatus}
            isAdvancing={advancingIds.has(quote.id)}
            onAdvance={() => onAdvance(quote.id, quote.status)}
          />
        ))}
        {quotes.length === 0 && (
          <p className="text-[11px] text-trail italic py-1">No quotes</p>
        )}
      </div>
    </div>
  );
}

// --- Quote Card (Desktop) ---

interface PipelineCardProps {
  quote: QuoteWithPackage;
  showAdvance: boolean;
  isAdvancing: boolean;
  onAdvance: () => void;
}

function PipelineCard({ quote, showAdvance, isAdvancing, onAdvance }: PipelineCardProps) {
  const priority = isPriorityQuote(quote);

  return (
    <div className="rounded-card bg-white border border-mist p-2.5 shadow-sm">
      <div className="flex items-start gap-2">
        {priority && (
          <span
            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold"
            title="High priority"
            aria-label="High priority quote"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-forest truncate">{quote.fullName}</p>
          <p className="text-[10px] text-trail capitalize">{quote.destination}</p>
          <p className="text-[10px] text-trail">Group: {quote.groupSize}</p>
        </div>
      </div>
      {showAdvance && (
        <button
          onClick={onAdvance}
          disabled={isAdvancing}
          className="mt-2 flex w-full items-center justify-center gap-1 rounded-btn bg-forest/5 px-2 py-1 text-[10px] font-medium text-forest transition-colors hover:bg-forest/10 disabled:opacity-50"
        >
          {isAdvancing ? 'Updating…' : 'Advance'}
          {!isAdvancing && <ChevronRight size={10} />}
        </button>
      )}
    </div>
  );
}

// --- Compact Quote Row (Mobile) ---

interface CompactQuoteRowProps {
  quote: QuoteWithPackage;
  showAdvance: boolean;
  isAdvancing: boolean;
  onAdvance: () => void;
}

function CompactQuoteRow({ quote, showAdvance, isAdvancing, onAdvance }: CompactQuoteRowProps) {
  const priority = isPriorityQuote(quote);

  return (
    <div className="flex items-center gap-2 rounded-btn bg-white border border-mist px-2.5 py-1.5">
      {priority && (
        <span
          className="h-2 w-2 shrink-0 rounded-full bg-gold"
          title="High priority"
          aria-label="High priority quote"
        />
      )}
      <div className="min-w-0 flex-1">
        <span className="text-[11px] font-semibold text-forest truncate block">{quote.fullName}</span>
        <span className="text-[10px] text-trail capitalize">{quote.destination} · {quote.groupSize} pax</span>
      </div>
      {showAdvance && (
        <button
          onClick={onAdvance}
          disabled={isAdvancing}
          className="shrink-0 flex items-center gap-0.5 rounded-btn bg-forest/5 px-2 py-1 text-[10px] font-medium text-forest transition-colors hover:bg-forest/10 disabled:opacity-50"
        >
          {isAdvancing ? '…' : <ChevronRight size={12} />}
        </button>
      )}
    </div>
  );
}
