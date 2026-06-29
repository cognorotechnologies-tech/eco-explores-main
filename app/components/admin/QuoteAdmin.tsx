'use client';

import { useEffect, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { destinationLabels } from '@/lib/data-labels';
import { apiClient } from '@/lib/api-client';
import { useRealtimeQuotes } from '@/lib/hooks/use-realtime-quotes';
import { RealtimeToast } from '@/components/admin/RealtimeToast';
import { useToast } from './Toast';
import type { QuoteRequest, QuoteStatus, TourPackage } from '@/lib/types';

const statuses: QuoteStatus[] = ['new', 'contacted', 'quoted', 'confirmed', 'cancelled'];

export function QuoteAdmin() {
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [packages, setPackages] = useState<Pick<TourPackage, 'id' | 'name'>[]>([]);
  const [filter, setFilter] = useState<QuoteStatus | 'all'>('all');
  const [source, setSource] = useState('Loading...');
  const toast = useToast();

  const { newQuotes, updatedQuotes, clearNewQuotes, isConnected } = useRealtimeQuotes();

  // Prepend new quotes to the list in real-time
  useEffect(() => {
    if (newQuotes.length === 0) return;
    setQuotes((prev) => {
      const existingIds = new Set(prev.map((q) => q.id));
      const fresh = newQuotes.filter((q) => !existingIds.has(q.id));
      return fresh.length > 0 ? [...fresh, ...prev] : prev;
    });
  }, [newQuotes]);

  // Update quote status changes in real-time
  useEffect(() => {
    if (updatedQuotes.length === 0) return;
    setQuotes((prev) =>
      prev.map((q) => {
        const updated = updatedQuotes.find((u) => u.id === q.id);
        return updated ? updated : q;
      })
    );
  }, [updatedQuotes]);

  useEffect(() => {
    apiClient.quotes().then((items) => {
      setQuotes(items);
      setSource('Supabase when configured, local fallback otherwise');
    });
    apiClient.packages().then((items) => {
      setPackages(items);
    });
  }, []);

  const visible = useMemo(() => quotes.filter((quote) => filter === 'all' || quote.status === filter), [quotes, filter]);

  async function updateStatus(id: string, status: QuoteStatus) {
    const next = quotes.map((quote) => quote.id === id ? { ...quote, status } : quote);
    setQuotes(next);
    try {
      await apiClient.updateQuote(id, { status });
      toast.success('Status updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status on server');
    }
  }

  return (
    <div>
      <RealtimeToast newQuotes={newQuotes} onDismissAll={clearNewQuotes} />
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">Quote inbox</span>
          <h1 className="mt-2 font-display text-display-sm text-forest">Smart quote requests</h1>
          <div className="mt-2 flex items-center gap-3">
            <p className="text-sm text-trail">{source}</p>
            {isConnected && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                Live
              </span>
            )}
          </div>
        </div>
        <select className="field max-w-56" value={filter} onChange={(e) => setFilter(e.target.value as QuoteStatus | 'all')}>
          <option value="all">All statuses</option>
          {statuses.map((status) => <option key={status}>{status}</option>)}
        </select>
      </div>
      <div className="mt-8 overflow-hidden rounded-card border border-forest/10 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-cream font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
            <tr><th className="p-4">Name</th><th>Destination</th><th>Package</th><th>Travel</th><th>Group</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {visible.map((quote) => {
              const pkg = packages.find((item) => item.id === quote.packageId);
              return (
                <tr key={quote.id} className="border-t border-forest/10">
                  <td className="p-4"><div className="font-bold text-forest">{quote.fullName}</div><div className="text-xs text-trail">{quote.phone}</div></td>
                  <td>{destinationLabels[quote.destination]}</td>
                  <td>{pkg?.name ?? 'Not sure'}</td>
                  <td>{quote.travelMonth} {quote.travelYear}</td>
                  <td>{quote.groupSize}</td>
                  <td><select className="field min-w-32" value={quote.status} onChange={(e) => updateStatus(quote.id, e.target.value as QuoteStatus)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></td>
                  <td><a className="inline-flex items-center gap-2 text-teal" href={`https://wa.me/${quote.phone.replace(/\D/g, '')}`}><MessageCircle size={16} /> WhatsApp</a></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
